{
  description = "Seating chart editor served by a Cloudflare Worker";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { nixpkgs, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      perSystem = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      tools = pkgs: [ pkgs.wrangler pkgs.tailwindcss_4 ];
    in
    {
      devShells = perSystem (pkgs: {
        default = pkgs.mkShellNoCC { packages = tools pkgs; };
      });

      # `nix run`: rebuild the css on change alongside the worker
      packages = perSystem (pkgs: {
        default = pkgs.writeShellApplication {
          name = "dev";
          runtimeInputs = tools pkgs;
          text = ''
            tailwindcss -i src/styles.css -o public/styles.css --watch=always &
            trap 'kill $!' EXIT
            wrangler dev "$@"
          '';
        };
      });
    };
}
