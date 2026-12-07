import type { MethodId, TrainingMethod } from './types.ts';

export const METHODS: TrainingMethod[] = [
  { id: 'daniels', name: 'Daniels', author: 'Jack Daniels', summary: 'Cada entrenamiento tiene un propósito.', characteristic: 'Alterna tramos rápidos y trabajo de resistencia, con límites de calidad según tu volumen.', minDays: 4, maxDays: 7, defaultDays: 5, sources: [{ title: 'Tipos de entrenamiento, por Jack Daniels', url: 'https://vdoto2.com/learn-more/training-definitions' }, { title: 'Entrenar según tu condición actual', url: 'https://support.vdoto2.com/v-o2-faq/' }] },
  { id: 'higdon', name: 'Higdon', author: 'Hal Higdon', summary: 'Una semana sencilla y fácil de seguir.', characteristic: 'Una sesión de velocidad o ritmo por semana, rodajes suaves y una tirada larga.', minDays: 4, maxDays: 6, defaultDays: 5, sources: [{ title: 'Medio maratón Intermediate 2', url: 'https://www.halhigdon.com/training-programs/half-marathon-training/intermediate-2-half-marathon/' }] },
  { id: 'hansons', name: 'Hansons', author: 'Keith y Kevin Hanson', summary: 'Seis días con trabajo repartido.', characteristic: 'Martes de series, jueves de ritmo de carrera y largo el domingo; miércoles libre.', minDays: 6, maxDays: 6, defaultDays: 6, sources: [{ title: 'Planes de Hansons', url: 'https://hansons-running.com/content/training-plans' }, { title: 'Progresión de la tirada larga', url: 'https://lukehumphreyrunning.com/long-run-pace-progression/' }] },
  { id: 'pfitzinger', name: 'Pfitzinger', author: 'Pete Pfitzinger', summary: 'Más resistencia durante la semana.', characteristic: 'Incluye un rodaje medio, una tirada larga y trabajo sostenido exigente.', minDays: 4, maxDays: 7, defaultDays: 5, sources: [{ title: 'Cómo se organizan sus planes', url: 'https://www.pfitzingercoaching.com/about-the-plans' }, { title: 'Ritmos respecto al umbral', url: 'https://www.pfitzingercoaching.com/training-pace-table' }] },
  { id: '8020', name: '80/20', author: 'Matt Fitzgerald', summary: 'La mayor parte del tiempo, suave.', characteristic: 'Limita el tiempo moderado o intenso al 20% semanal; calentamientos y descansos también cuentan.', minDays: 3, maxDays: 7, defaultDays: 5, sources: [{ title: 'Cómo leer un plan de running 80/20', url: 'https://www.8020endurance.com/understanding-your-8020-run-plan/' }, { title: 'Guía de intensidad', url: 'https://www.8020endurance.com/intensity-guidelines-for-80-20-running/' }] },
  { id: 'first', name: 'FIRST', author: 'Furman Institute', summary: 'Tres días corriendo, dos de otro deporte.', characteristic: 'Series, trabajo de ritmo y tirada larga en días separados; dos sesiones suaves de bici o natación.', minDays: 3, maxDays: 3, defaultDays: 3, sources: [{ title: 'FIRST: estructura y explicación de las sesiones', url: 'https://www.furman.edu/first/services-training-programs/' }, { title: 'Guía de ritmos publicada por Furman', url: 'https://www.furman.edu/first/wp-content/uploads/sites/168/2020/01/Fast-Results.pdf' }] }
];

export function getMethod(id: MethodId): TrainingMethod {
  const method = METHODS.find(method => method.id === id);
  if (!method) throw new Error('Selecciona uno de los métodos disponibles.');
  return method;
}
