/** Placeholder for engine functions whose tests are written but whose code is not. */
export const notImplemented = (name: string): never => {
  throw new Error(`${name} is not implemented yet`);
};
