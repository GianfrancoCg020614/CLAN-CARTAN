# V428 · Habitaciones, locales y ocupantes

Las fichas distinguen Libre, Ocupada u Ocupado, Inhabilitada o Inhabilitado y Por habilitar. Al terminar un contrato, el propietario decide en la ficha si habilita la unidad o la inhabilita.

Se puede editar alias, piso, tarifas, observaciones y tipo. Si cambia el tipo, la unidad obtiene el código de su nueva serie. Mantiene el mismo identificador de base de datos y conserva contratos, pagos y servicios. Cambiar tarifas se aplica a contratos nuevos.

Cada contrato activo permite registrar y editar varias fichas de ocupantes. La consulta de DNI reutiliza API Perú. El formulario acepta registro manual con o sin documento, número de hijos y el registro de cochera y vehículo. La ficha no cobra cochera ni modifica el cálculo de servicios.

El historial del cuarto muestra cambios de ficha y ediciones de ocupantes. Los contratos terminados conservan sus fichas para consulta. Los datos se consultan tras validar membresía y propiedad en Supabase.
