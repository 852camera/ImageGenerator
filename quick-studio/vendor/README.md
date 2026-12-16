# HEIC decoder

`heic-to-1.6.7.js` is the unmodified `dist/iife/heic-to.js` from the [heic-to 1.6.7 npm package](https://registry.npmjs.org/heic-to/-/heic-to-1.6.7.tgz). The package contains its source and build instructions. The bundle uses [libheif 1.23.7](https://github.com/strukturag/libheif/tree/v1.23.7) and [libde265 1.0.16](https://github.com/strukturag/libde265/tree/v1.0.16). See [the included license](heic-to-LICENSE.txt).

Quick Studio loads the decoder as a separate classic script so it works when opened directly from disk. To replace the decoder with a compatible build, update the script path in `index.html`. Quick Studio uses the global `HeicTo`, its `isHeic` method, and the `bitmap` output type.
