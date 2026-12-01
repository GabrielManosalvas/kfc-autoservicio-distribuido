/** Valida una cédula ecuatoriana (mismo algoritmo que dbo.fn_ValidarCedula). */
function validarCedula(cedula) {
  if (!/^\d{10}$/.test(cedula)) return false;
  const provincia = Number(cedula.slice(0, 2));
  if (!((provincia >= 1 && provincia <= 24) || provincia === 30)) return false;
  if (Number(cedula[2]) > 5) return false;
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let p = Number(cedula[i]) * (i % 2 === 0 ? 2 : 1);
    if (p > 9) p -= 9;
    suma += p;
  }
  return (10 - (suma % 10)) % 10 === Number(cedula[9]);
}

module.exports = { validarCedula };
