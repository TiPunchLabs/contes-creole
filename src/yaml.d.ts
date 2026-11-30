/** A YAML content file, parsed at build time by the `yamlContent` plugin (vite.config.ts). */
declare module "*.yaml" {
  const content: unknown;
  export default content;
}
