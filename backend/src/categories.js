import { z } from 'zod';
import { categoryType, patchOf, resource } from './resources.js';
import { categoryService } from './category-service.js';

export { categoryFields, requireCategory } from './category-service.js';

const icons = ['wallet', 'briefcase', 'food', 'transport', 'shopping', 'education', 'health', 'home', 'other'];
const schema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  type: categoryType,
  icon: z.enum(icons).nullable().optional(),
});
const update = patchOf(schema.omit({ type: true }));

export function categoryRoutes(db, security) {
  return resource(security, {
    query: z.strictObject({
      type: categoryType.optional(),
      q: z.string().trim().max(80).optional(),
    }),
    createSchema: schema,
    updateSchema: update,
    ...categoryService(db),
  });
}
