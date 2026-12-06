import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { validatePayload } from './server/security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Defensive API controls: bounded payloads, per-IP throttling, and structural validation.
const API_RATE_WINDOW_MS = 60_000;
const API_RATE_LIMIT = 12;
const apiRequests = new Map<string, { count: number; resetAt: number }>();

function apiGuard(req: express.Request, res: express.Response, next: express.NextFunction) {
  const now = Date.now();
  const ip = req.ip || 'unknown';
  if (apiRequests.size > 10_000) {
    for (const [key, entry] of apiRequests) {
      if (entry.resetAt <= now) apiRequests.delete(key);
    }
  }
  const current = apiRequests.get(ip);
  if (!current || current.resetAt <= now) {
    apiRequests.set(ip, { count: 1, resetAt: now + API_RATE_WINDOW_MS });
  } else if (current.count >= API_RATE_LIMIT) {
    res.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
    res.status(429).json({ error: 'Te veel AI-verzoeken. Probeer het later opnieuw.' });
    return;
  } else {
    current.count += 1;
  }
  if (!req.is('application/json')) {
    res.status(415).json({ error: 'Content-Type moet application/json zijn.' });
    return;
  }
  if (!validatePayload(req.body)) {
    res.status(400).json({ error: 'Ongeldige aanvraagstructuur of maximale veldlengte overschreden.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '128kb', strict: true }));
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') return next();
    return apiGuard(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze-layering', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is niet geconfigureerd op de server. Configureer je API-sleutel in Settings > Secrets om AI-analyses uit te voeren. Alle lokale SCENTLAB- en Excel-functies blijven offline beschikbaar.',
      });
      return;
    }

    const { base, partner, tier, excelReason, guideRule, localAnalysis } = req.body ?? {};
    if (!base || !partner) {
      res.status(400).json({ error: 'Zowel basisparfum als partnerparfum zijn vereist voor analyse.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `Je bent SCENTLAB, een nuchtere, wetenschappelijke parfumlaboratorium-analist.
Je taak is het uitvoeren van een gestructureerde layering-analyse in het Nederlands voor twee parfums.

STRIKTE REGELS:
1. Verzin NOOIT ontbrekende geurnoten, concentraties, oliepercentages of performancecijfers. Als noten of zwaarte ontbreken ("Onbekend" of lege array), benoem dat expliciet als onbekend in plaats van ze in te vullen.
2. Maak duidelijk onderscheid tussen gegevens uit het Excel-bestand / de SCENTLAB-database en jouw eigen AI-voorspelling.
3. Geef geen ongefundeerde zekerheid over subjectieve geurervaringen (gebruik formuleringen als "waarschijnlijk", "op basis van de bekende concentratie", "experimentele indicatie").
4. Beoordeel concentraties (EDC, EDT, EDP, Parfum, Extrait, Elixir) nooit uitsluitend op oliepercentage, maar bespreek projectie, sillage, levensduur, intensiteit en huidontwikkeling afzonderlijk.
5. Presenteer sprayaantallen nadrukkelijk als experimentele richtlijnen, niet als gegarandeerde resultaten.`;

      const promptPayload = {
        gekozenNiveau: tier || 'Vrije vergelijking',
        excelAanbeveling: excelReason || null,
        excelConcentratieRegel: guideRule || null,
        basisParfum: {
          huis: base.house,
          naam: base.name,
          segment: base.segment,
          concentratie: base.concentration,
          zwaarteOpSchaal10: base.heaviness ?? 'Onbekend',
          temperatuur: base.temp,
          geurnoten: base.notes?.length ? base.notes : 'Onbekend (niet in bron)',
          seizoen: base.season || base.matrixSeason || 'Onbekend',
          herkomst: base.provenance,
        },
        partnerParfum: {
          huis: partner.house,
          naam: partner.name,
          segment: partner.segment,
          concentratie: partner.concentration,
          zwaarteOpSchaal10: partner.heaviness ?? 'Onbekend',
          temperatuur: partner.temp,
          geurnoten: partner.notes?.length ? partner.notes : 'Onbekend (niet in bron)',
          seizoen: partner.season || partner.matrixSeason || 'Onbekend',
          herkomst: partner.provenance,
          bronLabel: partner.sourceLabel || null,
        },
        lokaleBerekening: localAnalysis || null,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyseer deze layering-combinatie op basis van uitsluitend de aangeleverde brongegevens:\n\n${JSON.stringify(promptPayload, null, 2)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              combinatieoverzicht: { type: Type.STRING, description: '1. Beknopt overzicht van de twee parfums, hun bronherkomst (Excel/SCENTLAB) en het gekozen niveau.' },
              geurprofielen: { type: Type.STRING, description: '2. Beschrijving van beide geurprofielen op basis van bekende noten of expliciete vermelding als noten ontbreken.' },
              overeenkomsten: { type: Type.STRING, description: '3. Overeenkomstige geurnoten of structurele raakvlakken.' },
              complementaireEigenschappen: { type: Type.STRING, description: '4. Hoe de twee geuren elkaar aanvullen (zoetheid, frisheid, donkerte, warmte, hout, oud).' },
              mogelijkeConflicten: { type: Type.STRING, description: '5. Mogelijke risico’s, botsende noten of geurvermoeidheid (of dat dit onbekend is bij ontbrekende noten).' },
              concentratieanalyse: { type: Type.STRING, description: '6. Analyse van de concentraties (EDC/EDT/EDP/Parfum/Extrait/Elixir) zonder enkel naar oliepercentage te kijken.' },
              verwachtePerformance: { type: Type.STRING, description: '7. Afzonderlijke inschatting van projectie, sillage, levensduur, intensiteit en ontwikkeling op de huid.' },
              sprayprotocol: { type: Type.STRING, description: '8. Praktisch protocol: volgorde, plaatsing, wachttijd en experimentele sprayaantallen.' },
              eindbeoordeling: { type: Type.STRING, description: '9. Nuchtere eindbeoordeling als AI-voorspelling, los van vaste bronfeiten.' },
              bronverantwoording: { type: Type.STRING, description: 'Duidelijk onderscheid tussen bronfeiten (Excel/SCENTLAB) en AI-voorspelling.' },
            },
            required: [
              'combinatieoverzicht',
              'geurprofielen',
              'overeenkomsten',
              'complementaireEigenschappen',
              'mogelijkeConflicten',
              'concentratieanalyse',
              'verwachtePerformance',
              'sprayprotocol',
              'eindbeoordeling',
              'bronverantwoording',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leeg antwoord ontvangen van Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
        ...parsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Onbekende fout bij AI-analyse.';
      console.error('Gemini layering analysis error:', message);

      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API-sleutel ongeldig of geweigerd. Controleer de sleutel in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Gemini API-limiet bereikt (429). Probeer het later opnieuw.',
        });
        return;
      }
      res.status(500).json({ error: 'AI-analyse mislukt. Probeer het later opnieuw.' });
    }
  });

  app.post('/api/generate-moodboard', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is niet geconfigureerd op de server. Gebruik de lokale moodboard-weergave of stel je sleutel in via Settings > Secrets.',
      });
      return;
    }

    const { base, partner, olfactoryAxes } = req.body ?? {};
    if (!base) {
      res.status(400).json({ error: 'Een geselecteerd basisparfum is vereist voor het Geur-Moodboard.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `Je bent SCENTLAB, een nuchtere en visueel sterke parfumlaboratorium-curator.
Je maakt een Geur-Moodboard (sfeerimpressie) op basis van de bekende gegevens van één parfum of een actieve layering-combinatie.

REGELS:
1. Verzin geen ontbrekende geurnoten als die in de bron ontbreken ("Onbekend"); baseer de sfeerimpressie dan expliciet op concentratie, segment, seizoen en karakter zonder fictieve ingrediënten te noemen.
2. Kies precies één 'backdropKey' uit: 'fresh_citrus', 'warm_amber', 'dark_oud_leather', 'woody_green'.
3. Geef 4 harmonieuze hex-kleurcodes in 'colorPalette' die passen bij het parfum en het kleurenpalet van een donker parfumlaboratorium.
4. Houd 'atmosphereSummary' helder, zintuiglijk en compact (2 tot 3 zinnen in het Nederlands).`;

      const payload = {
        basisParfum: {
          huis: base.house,
          naam: base.name,
          segment: base.segment,
          concentratie: base.concentration,
          temperatuur: base.temp,
          zwaarte: base.heaviness ?? 'Onbekend',
          noten: base.notes?.length ? base.notes : 'Onbekend (niet in bron)',
          seizoen: base.season || base.matrixSeason || 'Onbekend',
        },
        partnerParfum: partner
          ? {
              huis: partner.house,
              naam: partner.name,
              concentratie: partner.concentration,
              temperatuur: partner.temp,
              noten: partner.notes?.length ? partner.notes : 'Onbekend (niet in bron)',
            }
          : null,
        profielAssen: olfactoryAxes || null,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Genereer een Geur-Moodboard sfeerimpressie voor deze selectie:\n\n${JSON.stringify(payload, null, 2)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              backdropKey: {
                type: Type.STRING,
                enum: ['fresh_citrus', 'warm_amber', 'dark_oud_leather', 'woody_green'],
              },
              title: { type: Type.STRING, description: 'Korte sfeervolle titel van 2 tot 5 woorden.' },
              atmosphereSummary: { type: Type.STRING, description: 'Zintuiglijke sfeerimpressie in 2-3 zinnen.' },
              lightingMood: { type: Type.STRING, description: 'Lichtval en kleursfeer.' },
              materialTextures: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 tot 4 tactiele materialen of texturen.',
              },
              occasionAndTime: { type: Type.STRING, description: 'Passend moment, seizoen of setting.' },
              colorPalette: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 geldige hex-kleurcodes zoals #D97706.',
              },
              provenanceNote: {
                type: Type.STRING,
                description: 'Korte verantwoording welke brongegevens zijn gebruikt.',
              },
            },
            required: [
              'backdropKey',
              'title',
              'atmosphereSummary',
              'lightingMood',
              'materialTextures',
              'occasionAndTime',
              'colorPalette',
              'provenanceNote',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leeg antwoord ontvangen van Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        ...parsed,
        source: 'ai',
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Onbekende fout bij moodboard-generatie.';
      console.error('Gemini moodboard error:', message);
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API-sleutel ongeldig of geweigerd. Controleer Settings > Secrets.',
        });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Gemini API-limiet bereikt (429). Probeer het later opnieuw.',
        });
        return;
      }
      res.status(500).json({ error: 'Moodboard-generatie mislukt. Probeer het later opnieuw.' });
    }
  });

  app.post('/api/scent-harmony-review', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is niet geconfigureerd op de server. Stel je API-sleutel in via Settings > Secrets om een AI Scent Harmony Review uit te voeren.',
      });
      return;
    }

    const { base, activePairing, combinations } = req.body ?? {};
    if (!base || !Array.isArray(combinations) || combinations.length === 0) {
      res.status(400).json({
        error: 'Een basisparfum en minimaal één layering-combinatie zijn vereist voor de Scent Harmony Review.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `Je bent SCENTLAB's hoofdparfumeur en zintuiglijk evaluator.
Je levert een kwalitatieve 'Scent Harmony Review' in het Nederlands voor een gekozen set parfumcombinaties (de 4 layering-niveaus en eventueel een actief geselecteerde combinatie).

STRIKTE REGELS:
1. Verzin NOOIT ontbrekende geurnoten, zwaartecijfers of oliepercentages. Als noten of zwaarte bij een parfum ontbreken ("Onbekend" of leeg), benoem dat expliciet en baseer je kwalitatieve review op de bekende gegevens (concentratie, segment, temperatuur, matrixreden).
2. Geef helder, praktisch en deskundig kwalitatief advies over:
   - Balans (hoe zoetheid, frisheid, warmte, hout en donkerte samenvloeien of contrasteren tussen basis en partners)
   - Projectie & sillage (welke laag het verst draagt, risico op overprojectie of verstikking, en hoe dosering/plaatsing dit stuurt)
3. Maak een scherp onderscheid tussen bronfeiten (Excel Master Matrix / SCENTLAB-database) en jouw kwalitatieve AI-advies.
4. Houd formuleringen verfijnd, concreet en bruikbaar op de huid ("waarschijnlijk", "indicatief", "op basis van bekende concentratie").`;

      const promptPayload = {
        basisParfum: {
          huis: base.house,
          naam: base.name,
          segment: base.segment,
          concentratie: base.concentration,
          zwaarteOpSchaal10: base.heaviness ?? 'Onbekend',
          temperatuur: base.temp,
          geurnoten: base.notes?.length ? base.notes : 'Onbekend (niet in bron)',
          seizoen: base.season || base.matrixSeason || 'Onbekend',
          herkomst: base.provenance,
        },
        actieveCombinatie: activePairing
          ? {
              tier: activePairing.tier,
              partnerHuis: activePairing.partnerHouse,
              partnerNaam: activePairing.partnerName,
              concentratieInteractie: activePairing.concentrationRelation || 'Onbekend',
              verwachteBalans: activePairing.expectedBalance || 'Onbekend',
            }
          : null,
        gekozenCombinaties: combinations.map((c: Record<string, unknown>) => ({
          tier: c.tier,
          subtitle: c.subtitle,
          aanbevelingBron: c.recommendationSource,
          partnerHuis: c.partnerHouse,
          partnerNaam: c.partnerName,
          partnerSegment: c.partnerSegment,
          partnerConcentratie: c.partnerConcentration,
          partnerZwaarteOpSchaal10: c.partnerHeaviness ?? 'Onbekend',
          partnerTemperatuur: c.partnerTemp,
          partnerGeurnoten:
            Array.isArray(c.partnerNotes) && c.partnerNotes.length > 0
              ? c.partnerNotes
              : 'Onbekend (niet in bron)',
          matrixReden: c.reason || null,
          verwachteBalans: c.expectedBalance || null,
          intensiteit: c.intensityLabel || null,
        })),
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Geef een kwalitatieve Scent Harmony Review (met nadruk op balans en projectie) voor deze gekozen parfumcombinaties:\n\n${JSON.stringify(promptPayload, null, 2)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallHarmonyTitle: {
                type: Type.STRING,
                description: 'Korte kwalitatieve titel voor het harmonie-oordeel (3 tot 7 woorden).',
              },
              kwalitatieveReview: {
                type: Type.STRING,
                description:
                  'Overkoepelende kwalitatieve analyse van de samenhang tussen het basisparfum en de gekozen combinaties (2-4 zinnen).',
              },
              balansAdvies: {
                type: Type.STRING,
                description:
                  'Concreet advies over olfactorische balans (fris vs. warm, zoet vs. hout/donker) en welke combinatie het best in balans blijft.',
              },
              projectieEnSillageAdvies: {
                type: Type.STRING,
                description:
                  'Concreet advies over projectie, sillage en draagkracht per concentratie-interactie, inclusief aandachtspunten tegen overheersing.',
              },
              combinatieReviews: {
                type: Type.ARRAY,
                description: 'Per aangeboden tier (GOED, BETER, BEST, GLOEDNIEUW) een korte kwalitatieve duiding.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    tier: {
                      type: Type.STRING,
                      enum: ['GOED', 'BETER', 'BEST', 'GLOEDNIEUW'],
                    },
                    partnerSummary: {
                      type: Type.STRING,
                      description: 'Naam van het partnerparfum en zijn concentratie.',
                    },
                    harmonyVerdict: {
                      type: Type.STRING,
                      description: 'Kwalitatief oordeel over geurharmonie en projectieverloop (1-2 zinnen).',
                    },
                    balansPunt: {
                      type: Type.STRING,
                      description: 'Kort kernlabel voor balans/projectie (bijv. "Frisse lift · Medium projectie").',
                    },
                  },
                  required: ['tier', 'partnerSummary', 'harmonyVerdict', 'balansPunt'],
                },
              },
              bronverantwoording: {
                type: Type.STRING,
                description:
                  'Beknopte vermelding wat uit Excel/SCENTLAB-brongegevens komt versus kwalitatieve AI-beoordeling.',
              },
            },
            required: [
              'overallHarmonyTitle',
              'kwalitatieveReview',
              'balansAdvies',
              'projectieEnSillageAdvies',
              'combinatieReviews',
              'bronverantwoording',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Leeg antwoord ontvangen van Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
        ...parsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Onbekende fout bij Scent Harmony Review.';
      console.error('Gemini scent harmony review error:', message);
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API-sleutel ongeldig of geweigerd. Controleer Settings > Secrets.',
        });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Gemini API-limiet bereikt (429). Probeer het later opnieuw.',
        });
        return;
      }
      if (message.includes('503') || message.includes('UNAVAILABLE')) {
        res.status(503).json({
          error: 'De AI-modelserver ervaart tijdelijk hoge drukte (503). Probeer de Scent Harmony Review over enkele seconden opnieuw.',
        });
        return;
      }
      res.status(500).json({ error: 'Scent Harmony Review mislukt. Probeer het later opnieuw.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 still executes wsTransport.connect() to port 24678 in middlewareMode
    // even when hmr: false and ws: false. Neutralize wsTransport so no broken WS
    // connection is attempted in the preview iframe while keeping CSS/HMR stubs intact.
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl);
        if (!result) {
          next();
          return;
        }
        const patchedCode = result.code.replace(
          /let wsTransport = createWebSocketModuleRunnerTransport\([\s\S]*?\}\);/,
          'let wsTransport = { async connect() {}, disconnect() {}, send() {} };',
        );
        res
          .status(200)
          .set({
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-cache',
          })
          .send(patchedCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const HOST = process.env.HOST || (isProduction ? '0.0.0.0' : '127.0.0.1');
  app.listen(PORT, HOST, () => {
    console.log(`SCENTLAB server listening on http://${HOST}:${PORT}`);
  });
}

startServer();
