import type { Model } from "mongoose";

/** Next free code such as RCP-000012, based on the highest one in use (not on a count). */
async function nextCode(
  model: Model<any>,
  field: string,
  prefix: string,
  width: number
): Promise<string> {
  const [row] = await model.aggregate([
    { $match: { [field]: { $regex: `^${prefix}-\\d+$` } } },
    {
      $group: {
        _id: null,
        max: {
          $max: {
            $toLong: { $arrayElemAt: [{ $split: [`$${field}`, "-"] }, 1] },
          },
        },
      },
    },
  ]);
  return `${prefix}-${String(Number(row?.max || 0) + 1).padStart(width, "0")}`;
}

/** Creates a document with a unique code, retrying if another request takes it first. */
export async function createWithCode<T>(
  model: Model<T>,
  field: string,
  prefix: string,
  width: number,
  data: Record<string, unknown>
) {
  for (let attempt = 0; ; attempt++) {
    const code = await nextCode(model, field, prefix, width);
    try {
      return await model.create({ ...data, [field]: code } as any);
    } catch (error: any) {
      const codeTaken = error?.code === 11000 && error?.keyPattern?.[field];
      if (!codeTaken || attempt >= 9) throw error;
    }
  }
}

/** Makes user text safe to use inside a search pattern. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
