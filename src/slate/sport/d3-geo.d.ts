// footykit (the pinned fallback copy, footyPinned.ts) reaches its travel map through its Slate part: the map is never
// drawn here, so its d3-geo is typed loosely instead of adding its types as a dependency.
declare module "d3-geo";
