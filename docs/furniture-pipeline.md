# Furniture artwork

The 16 additional furniture models come from [KayKit Furniture Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0), created by Kay Lousberg and released under CC0. The source revision used was `96d5930a8dbdb363409bbc2d3341718b00e17c9c`. The original license is included in [licenses/KayKit-Furniture-Bits.txt](licenses/KayKit-Furniture-Bits.txt).

The wall television is an original procedural Blender model in `scripts/render-furniture.py`. The shipped transparent PNGs include four directions per item. The game loads them on demand. Footprints and anchors are provisional and can be refined after visual checks.

## Rebuild

Use Blender 5.3, Python and Pillow. Clone the source repository outside this project. From the project root, run the following commands with paths adjusted for your machine.

```powershell
python -m pip install Pillow
& "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/render-furniture.py -- --source "C:/path/to/KayKit-Furniture-Bits-1.0/addons/kaykit_furniture_bits/Assets/gltf" --out "C:/temp/tile-style-render"
python scripts/crop-furniture.py --input "C:/temp/tile-style-render"
npm run verify
```

The render step writes PNGs and `anchors.json`. The crop step writes the game sprites and generated TypeScript catalog. Use `--only` with asset IDs for a partial render, then merge the resulting anchors and sprites with a full render before regenerating the catalog.
