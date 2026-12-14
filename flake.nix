{
  description = "rePlace Home Manager module";

  outputs = { self }: {
    homeManagerModules.default = import ./nix/home-manager.nix;
    homeModules.default = self.homeManagerModules.default;
  };
}
