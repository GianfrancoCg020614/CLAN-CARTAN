begin;
do $$
declare unit_ref bigint; lease_ref uuid:=gen_random_uuid(); occupant uuid;
begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 unit_ref:=public.ma_add_unit_v428(1,'HABITACION','Habitación de prueba','1',30,400,'Ventana');
 insert into public.ma_leases(id,reseller_id,unit_id,state) values(lease_ref,public.ma_guard(),unit_ref,'ACTIVE');
 perform public.ma_update_unit_v428(unit_ref,'LOCAL','Local de prueba','2',35,500,'Puerta nueva');
 assert (select kind='LOCAL' and observations='Puerta nueva' from public.ma_units where id=unit_ref);
 assert (select unit_id=unit_ref from public.ma_leases where id=lease_ref);
 occupant:=public.ma_save_occupant_v428(null,lease_ref,'Persona uno','DNI','12345678',2,true,'MOTO','A12-345');
 perform public.ma_save_occupant_v428(null,lease_ref,'Persona dos','OTHER',null,0,false,null,null);
 assert (select count(*)=2 from public.ma_occupants_v428(lease_ref));
 begin perform public.ma_save_occupant_v428(null,lease_ref,'Duplicado','DNI','12345678',0,false,null,null);
  raise exception 'Duplicado aceptado';
 exception when raise_exception then if sqlerrm<>'Ese documento ya está registrado en este contrato' then raise;end if;end;
 perform public.ma_save_occupant_v428(occupant,lease_ref,'Persona uno','DNI','12345678',3,false,'MOTO','A12-345');
 assert (select count(*)=1 from public.ma_unit_revisions_v428(unit_ref) where subject='OCUPANTE' and old_values->>'children'='2' and new_values->>'children'='3');
 assert (select count(*)=1 from public.ma_unit_revisions_v428(unit_ref) where old_values->>'kind'='HABITACION' and new_values->>'kind'='LOCAL');
 assert not has_function_privilege('anon','public.ma_occupants_v428(uuid)','execute');
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 begin perform public.ma_occupants_v428(lease_ref);raise exception 'Lectura ajena permitida';
 exception when raise_exception then if sqlerrm<>'Contrato no disponible' then raise;end if;end;
end $$;
rollback;
