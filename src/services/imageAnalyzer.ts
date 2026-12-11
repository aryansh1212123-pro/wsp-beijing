export interface VisualImageAnalysis {
  domain: 'crop' | 'plant' | 'waste';
  greenPct: number;
  yellowPct: number;
  brownDarkPct: number;
  whitePalePct: number;
  blueRedBrightPct: number;
  brightMetallicPct: number;
  headline: string;
  observations: string[];
  recommendedActions: string[];
  disclaimer: string;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function isSupportedImageFile(file: File): boolean {
  return ALLOWED_MIME_TYPES.has(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.8,
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawUrl, mimeType: 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl: compressed, mimeType: 'image/jpeg' });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeImageOfflineVisuals(
  dataUrl: string,
  domain: 'crop' | 'plant' | 'waste',
): Promise<VisualImageAnalysis> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => {
      resolve({
        domain,
        greenPct: 0,
        yellowPct: 0,
        brownDarkPct: 0,
        whitePalePct: 0,
        blueRedBrightPct: 0,
        brightMetallicPct: 0,
        headline: 'Visual Pixel Inspection Unavailable',
        observations: ['Could not decode pixels locally; select visible symptoms below for guidance.'],
        recommendedActions: ['Use the symptom checklist or switch to Online Mode for cloud vision inspection.'],
        disclaimer: 'Offline visual heuristics never replace agricultural lab or veterinary diagnosis.',
      });
    };
    img.onload = () => {
      const size = 96;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          domain,
          greenPct: 33,
          yellowPct: 10,
          brownDarkPct: 10,
          whitePalePct: 15,
          blueRedBrightPct: 10,
          brightMetallicPct: 22,
          headline: 'Offline Heuristic Summary',
          observations: ['Canvas inspection unavailable in this browser context.'],
          recommendedActions: ['Combine photo review with local symptom selection.'],
          disclaimer: 'Offline guidance is educational only.',
        });
        return;
      }

      ctx.drawImage(img, 0, 0, size, size);
      const pixels = ctx.getImageData(0, 0, size, size).data;
      let green = 0;
      let yellow = 0;
      let brownDark = 0;
      let whitePale = 0;
      let vividSynth = 0;
      let neutralGrey = 0;
      const total = size * size;

      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const diff = max - min;

        if (g > r + 15 && g > b + 15 && g > 55) {
          green += 1;
        } else if (r > 135 && g > 115 && b < 105 && Math.abs(r - g) < 55) {
          yellow += 1;
        } else if ((r > g && r - b > 18 && max < 145) || max < 55) {
          brownDark += 1;
        } else if (min > 195 && diff < 28) {
          whitePale += 1;
        } else if (diff < 24 && min >= 95 && max <= 195) {
          neutralGrey += 1;
        } else if (b > g + 25 || r > g + 45) {
          vividSynth += 1;
        }
      }

      const greenPct = Math.round((green / total) * 100);
      const yellowPct = Math.round((yellow / total) * 100);
      const brownDarkPct = Math.round((brownDark / total) * 100);
      const whitePalePct = Math.round((whitePale / total) * 100);
      const blueRedBrightPct = Math.round((vividSynth / total) * 100);
      const brightMetallicPct = Math.round((neutralGrey / total) * 100);

      if (domain === 'waste') {
        const observations: string[] = [
          `Visual color signature: ${greenPct}% organic/green, ${brownDarkPct}% cardboard/soil/dark tones, ${brightMetallicPct}% grey/metallic tones, ${blueRedBrightPct}% vivid synthetic hues, ${whitePalePct}% pale/clear surface.`,
        ];
        let headline = 'Likely Mixed Recyclable / Dry Material';
        let recommendedActions = [
          'Check for a resin code (PET #1 / HDPE #2) or paper/cardboard symbol before binning.',
          'Rinse food residue with a small splash of water and dry before placing in Dry Recyclables.',
        ];
        if (greenPct + brownDarkPct > 52 && blueRedBrightPct < 15) {
          headline = 'Likely Organic / Wet Compostable or Unbleached Paper';
          recommendedActions = [
            'If food/plant scraps: place in Wet Organic / Home Compost bin.',
            'If clean brown cardboard: flatten dry and place in Paper Recycling.',
          ];
        } else if (brightMetallicPct > 35 && whitePalePct > 15) {
          headline = 'Likely Clean Metal, Glass, or Rigid Packaging';
          recommendedActions = [
            'Metal cans/foil & glass jars are endlessly recyclable — keep dry and separate from wet waste.',
            'Do not crush glass; wrap sharp edges safely.',
          ];
        } else if (blueRedBrightPct > 22) {
          headline = 'Likely Colored Plastic / Polymer Packaging';
          recommendedActions = [
            'Check thickness: rigid bottles (#1/#2/#5) go to Dry Plastic Recycling.',
            'Multi-layer crisp packets or thin carry films belong in clean dry-waste collection for co-processing.',
          ];
        }
        resolve({
          domain,
          greenPct,
          yellowPct,
          brownDarkPct,
          whitePalePct,
          blueRedBrightPct,
          brightMetallicPct,
          headline,
          observations,
          recommendedActions,
          disclaimer:
            'Offline visual color scan estimates material family only. Follow your municipality’s Wet / Dry / Hazardous segregation rules.',
        });
        return;
      }

      const observations: string[] = [
        `Foliage pixel scan: ${greenPct}% healthy green, ${yellowPct}% yellowing (chlorosis cues), ${brownDarkPct}% dark/brown tones, ${whitePalePct}% pale/powdery tones.`,
      ];
      const recommendedActions: string[] = [];
      let headline = 'Predominantly Green Foliage Observed';

      if (yellowPct >= 14) {
        headline = 'Noticeable Yellowing (Chlorosis Cues) Detected';
        observations.push(
          'Elevated yellow pixel share may correspond to nitrogen/iron deficiency, waterlogging, or early rust/viral stress depending on spot pattern.',
        );
        recommendedActions.push(
          'Check soil moisture 5 cm deep before watering again; avoid standing water.',
          'Inspect undersides of leaves for aphids, whiteflies, or orange-yellow rust pustules.',
          domain === 'crop'
            ? 'For field crops, consult a Soil Health Card or nearby Krishi Vigyan Kendra (KVK) before applying any chemical inputs.'
            : 'Flush pot gently if salts built up and feed balanced vermicompost.',
        );
      } else if (brownDarkPct >= 28 && greenPct < 35) {
        headline = 'Dark Lesions, Scorch, or Dry Tissue Detected';
        observations.push(
          'Higher dark/brown ratio can indicate fungal leaf spot, heat/sun scorch, or dry soil background.',
        );
        recommendedActions.push(
          'Prune heavily spotted lower leaves with clean shears and dispose away from compost if fungal blight is suspected.',
          'Water at soil root level in morning rather than wetting foliage at night.',
        );
      } else if (whitePalePct >= 28 && greenPct >= 15) {
        headline = 'Pale Patches or High Surface Reflection';
        observations.push(
          'White/pale patches on leaves can reflect powdery mildew or glare from bright lighting.',
        );
        recommendedActions.push(
          'Check if white film rubs off leaves (powdery mildew); improve airflow between plants.',
        );
      } else {
        recommendedActions.push(
          'Continue consistent morning watering and inspect leaf undersides weekly.',
        );
      }

      resolve({
        domain,
        greenPct,
        yellowPct,
        brownDarkPct,
        whitePalePct,
        blueRedBrightPct,
        brightMetallicPct,
        headline,
        observations,
        recommendedActions,
        disclaimer:
          domain === 'crop'
            ? 'Offline image color scan provides non-diagnostic visual clues only. Consult a local Krishi Vigyan Kendra (KVK) or agronomist before spraying pesticides or fertilizers.'
            : 'Offline image color scan is educational guidance; confirm pests/diseases visually on leaf undersides.',
      });
    };
    img.src = dataUrl;
  });
}
