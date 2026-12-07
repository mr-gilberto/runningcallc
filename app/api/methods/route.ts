import { METHODS } from '../../../lib/training/methods.js';

export function GET(): Response {
  return Response.json({ methods: METHODS, planType: 'original-principle-based-block', attribution: 'Estructuras propias inspiradas en fuentes públicas; no son planes oficiales de los autores.' });
}
