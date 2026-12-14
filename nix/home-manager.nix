{ pkgs, ... }:

let
  # Application release version.
  version = "1.1.1";

  # Detect the current system architecture.
  system = pkgs.stdenv.hostPlatform.system;

  # AppImage release assets and their corresponding hashes.
  builds = {
    aarch64-linux = {
      arch = "arm64";
      hash = "sha256-Z0a8VFTJB1nD79NXW0GjLkRLerindrOozn5QGX7ZNI0=";
    };

    x86_64-linux = {
      arch = "x86_64";
      hash = "sha256-jonFJ9cxPH7sCsCQX4yVpKyW4uI0CYsqK0sajyxz5YM=";
    };
  };

  # Select the appropriate build for the current system.
  build = builds.${system} or (throw "Unsupported system: ${system}");

  # Download the architecture-specific AppImage.
  appImage = pkgs.fetchurl {
    url = "https://github.com/da-stoi/rePlace/releases/download/v${version}/rePlace-${version}-linux-${build.arch}.AppImage";
    inherit (build) hash;
  };

  # Download the application icon from the GitHub repository.
  icon = pkgs.fetchurl {
    url = "https://raw.githubusercontent.com/da-stoi/rePlace/refs/heads/main/resources/icon.png";
    hash = "sha256-eZvzLRURH4UhwYhyMiZlHfjMKR8eSZdspPxdaW1mHks=";
  };

  # Wrap the AppImage for compatibility with NixOS.
  replace = pkgs.appimageTools.wrapType2 {
    pname = "replace";
    inherit version;
    src = appImage;

    # Additional runtime dependencies required by the application.
    extraPkgs = pkgs: with pkgs; [
      libsecret
    ];

    meta = {
      description = "Customize reMarkable tablet screens.";
      homepage = "https://github.com/da-stoi/rePlace";
      platforms = builtins.attrNames builds;
      mainProgram = "replace";
    };
  };

in {
  # Install rePlace.
  home.packages = [ replace ];

  # Register rePlace in the desktop application menu.
  xdg.desktopEntries.replace = {
    name = "rePlace";
    comment = "Customize reMarkable tablet screens.";
    exec = "${replace}/bin/replace";
    terminal = false;
    categories = [ "Utility" ];

    # Use the downloaded application icon.
    icon = "${icon}";
  };
}
