# Publicar en el AUR

Todo está listo menos dos cosas que dependen de ti: **una cuenta en el AUR** y
que los binarios del release sean accesibles.

## Requisito previo: visibilidad

El repositorio es **privado**, así que `makepkg` de cualquier usuario fallaría al
descargar el tarball. Para publicar el paquete en el AUR hay que elegir una:

- **Hacer público `KryptAle/prealertapp`.** Ojo: `ui/seed.json` contiene
  direcciones, teléfonos y códigos de casillero reales. Habría que sustituirlo
  por datos de ejemplo antes.
- O publicar solo los binarios en un repositorio público aparte.

La primera opción es más simple; la segunda, más segura.

## Cuando el release sea accesible

```bash
# 1. Crear el paquete localmente
git clone ssh://aur@aur.archlinux.org/prealertapp-bin.git
cd prealertapp-bin
cp /ruta/al/repo/packaging/aur/PKGBUILD .

# 2. Calcular el hash real (ahora lleva SKIP)
updpkgsums

# 3. Generar el archivo de metadatos del AUR
makepkg --printsrcinfo > .SRCINFO

# 4. Comprobar que compila
makepkg -f --nodeps

# 5. Publicar
git add PKGBUILD .SRCINFO
git commit -m "Prealertapp $pkgver"
git push
```

Después, cualquier usuario de Arch/CachyOS lo instala con:

```bash
yay -S prealertapp-bin
```

Y las actualizaciones llegan con `yay -Syu`, sin descargar nada a mano.

## Cada versión nueva

1. En este repositorio: subir la etiqueta (`v0.6.1`, …) y esperar a que la CI
   publique el `prealertapp-<ver>-x86_64.tar.gz`.
2. En el repo del AUR: actualizar `pkgver`, ejecutar `updpkgsums`,
   `makepkg --printsrcinfo > .SRCINFO`, escribir `pkgrel=1` y hacer commit.
