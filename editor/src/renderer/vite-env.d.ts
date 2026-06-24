/// <reference types="vite/client" />

declare global {
  interface Window {
    myverseEditor?: {
      ping(): string;
      platform(): string;
    };
  }
}

declare module "*.yaml?raw" {
  const content: string;
  export default content;
}

export {};
