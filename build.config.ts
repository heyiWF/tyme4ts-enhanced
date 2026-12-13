import {defineBuildConfig} from "unbuild";
import {copyFileSync} from "node:fs";

export default defineBuildConfig({
    entries: [
        "lib/index",
    ],
    externals: ["./mastersung.json"],
    clean: true,
    declaration: true,
    rollup: {
        emitCJS: true,
    },
    hooks: {
        // The Wiki and both package entry points load the same adjacent JSON asset.
        "rollup:options"(_ctx, options) {
            options.plugins = [{
                name: "mastersung-asset",
                resolveId(id) {
                    if (id === "../../docs/mastersung.json") {
                        return {id: "./mastersung.json", external: true, attributes: {type: "json"}};
                    }
                },
            }, options.plugins];
        },
        "rollup:done"() {
            copyFileSync("docs/mastersung.json", "dist/lib/mastersung.json");
        },
    },
});
