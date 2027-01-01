# Source of the bundled 3D script

`shopify/assets/v5-flip-3d.js` is built from `v5-flip-3d.src.js`. Edit the source, then:

    npm i three@0.160.0 esbuild
    npx esbuild v5-flip-3d.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=../shopify/assets/v5-flip-3d.js
