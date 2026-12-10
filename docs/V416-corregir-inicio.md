# V416 · Fecha de inicio en la corrección

En **Ficha del préstamo → Acciones → Corregir préstamo**, la fecha de inicio se puede editar en un préstamo activo sin abonos. Cambiarla propone un nuevo vencimiento según el plazo. El vencimiento sigue siendo editable. El formulario requiere indicar el motivo y confirmar.

Supabase bloquea el préstamo durante la corrección. Si se cambia el inicio, redistribuye las fechas del cronograma existente y guarda la fecha anterior y la nueva en el historial. Los cambios de importes pasan por la corrección existente. Las pruebas usan datos sintéticos.

Para recuperar V415, clona el bundle anterior y verifica el commit. La reversión de la interfaz se publica desde main. Para deshabilitar el cambio en el servidor, restaura la definición anterior de cy371_mutate mediante una migración revisada. Conserva las columnas de auditoría.
