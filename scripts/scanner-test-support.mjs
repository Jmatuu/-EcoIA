import { registerHooks } from 'node:module';

// Resolve the feature's extensionless TypeScript imports as Metro does.
const scanner = new URL('../src/features/scanner/', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const local = context.parentURL?.startsWith(scanner.href) && specifier.startsWith('./');
    const resolved = next(local ? specifier + '.ts' : specifier, context);
    if (resolved.url.startsWith(scanner.href)) return { ...resolved, format: 'module-typescript' };
    return resolved;
  },
});
export const { classificationEndpoint, createAnalysis } = await import('../src/features/scanner/classification-client.ts');
export const { fromBlob, fromPictureRef, fromTemporaryFile, preparePhoto, PhotoError } =
  await import('../src/features/scanner/prepare-photo.ts');
hooks.deregister();
