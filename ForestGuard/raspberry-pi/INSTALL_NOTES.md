# Installation notes

The dashboard source expects `public/vendor/three.min.js` (Three.js r128). The source document explicitly says this vendor file is not included. Obtain the matching r128 browser build and place it at that path before using the 3D view. The rest of the server dependencies are declared in `package.json`.

The reconstructed source is derived from a PDF code listing; inspect and test before deployment.
