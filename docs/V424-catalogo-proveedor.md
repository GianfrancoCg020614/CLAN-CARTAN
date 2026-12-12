# V424 · Catálogo e identidad del proveedor

El catálogo coloca la búsqueda y categorías junto al encabezado de productos. La tarjeta muestra la portada, ID comercial, logo, disponibilidad y precio. La descripción completa y las condiciones se consultan al abrir la ficha.

En Mis publicaciones y Mi perfil, el Súper reseller autorizado registra su ID comercial y un logo de hasta 2 MB en JPG, PNG o WebP. El catálogo muestra esa identidad en todas las publicaciones visibles del mismo proveedor. El ID es único sin distinguir mayúsculas y queda bloqueado para el proveedor. Su logo se puede actualizar.

En Administración → Usuarios → Ver ficha → Perfil de proveedor, ADMIN puede corregir el ID registrado y debe dejar el motivo. Supabase registra el ID anterior y nuevo, el administrador y la fecha. Las publicaciones anteriores conservan su disponibilidad. Para crear publicaciones nuevas, el servidor exige el perfil comercial registrado. Los vendedores que todavía no se registren muestran el rótulo general.

La migración no cambia el inventario, los precios, las compras ni la billetera. Para habilitar temporalmente la publicación anterior durante una reversión, retirar el trigger `cc424_require_supplier` previa autorización. Se recomienda conservar las tablas, los archivos y el historial.
