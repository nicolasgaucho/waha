export type PresetAccent = 'petrol' | 'indigo' | 'berry' | 'ochre';

export interface AccentDef {
  id: PresetAccent;
  label: string;
  swatch: string;
  ramp: Record<string, string>;
}

export const ACCENTS: Record<PresetAccent, AccentDef> = {
  petrol: {
    id: 'petrol',
    label: 'Petrol',
    swatch: '#12707a',
    ramp: {
      'hd-accent': '#12707a',
      'hd-a950': '#0a3338',
      'hd-a800': '#0d4f57',
      'hd-a700': '#12707a',
      'hd-a600': '#198591',
      'hd-a400': '#55b4bc',
      'hd-a100': '#dff1f1',
    },
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#4338ca',
    ramp: {
      'hd-accent': '#4338ca',
      'hd-a950': '#1e1b4b',
      'hd-a800': '#312e81',
      'hd-a700': '#4338ca',
      'hd-a600': '#4f46e5',
      'hd-a400': '#818cf8',
      'hd-a100': '#e0e7ff',
    },
  },
  berry: {
    id: 'berry',
    label: 'Berry',
    swatch: '#9d174d',
    ramp: {
      'hd-accent': '#9d174d',
      'hd-a950': '#500724',
      'hd-a800': '#831843',
      'hd-a700': '#9d174d',
      'hd-a600': '#be185d',
      'hd-a400': '#f472b6',
      'hd-a100': '#fce7f3',
    },
  },
  ochre: {
    id: 'ochre',
    label: 'Ochre',
    swatch: '#b45309',
    ramp: {
      'hd-accent': '#b45309',
      'hd-a950': '#451a03',
      'hd-a800': '#78350f',
      'hd-a700': '#b45309',
      'hd-a600': '#d97706',
      'hd-a400': '#fbbf24',
      'hd-a100': '#fef3c7',
    },
  },
};

export function obterAccentAtual(): PresetAccent {
  try {
    const salvo = localStorage.getItem('connectapi.accent') as PresetAccent | null;
    if (salvo && ACCENTS[salvo]) return salvo;
  } catch {
    // ignora
  }
  return 'petrol';
}

export function aplicarAccent(id: PresetAccent) {
  const def = ACCENTS[id] || ACCENTS.petrol;
  const root = document.documentElement;
  Object.entries(def.ramp).forEach(([k, v]) => {
    root.style.setProperty(`--${k}`, v);
  });
  try {
    localStorage.setItem('connectapi.accent', id);
    localStorage.setItem('connectapi.accent_ramp', JSON.stringify(def.ramp));
  } catch {
    // ignora
  }
}
