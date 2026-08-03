// Allows `import html from "./file.html"` — esbuild's "text" loader turns it into a string.
declare module "*.html" {
  const content: string;
  export default content;
}

// Allows `import icon from "./file.png"` — esbuild's "dataurl" loader turns it into a data: URL string.
declare module "*.png" {
  const dataUrl: string;
  export default dataUrl;
}
