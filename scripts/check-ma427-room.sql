begin;
do $$
declare property_id bigint; unit_id bigint;
begin
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
 property_id:=public.ma_save_property_v427(null,'Edificio Norte','Referencia de prueba',3);
 assert (select room_count=3 from public.ma_properties where id=property_id);
 perform public.ma_save_property_v427(property_id,'Edificio Sur','Dirección ajustada',5);
 assert (select name='Edificio Sur' and room_count=5 from public.ma_properties where id=property_id);
 insert into public.ma_units(reseller_id,property_id,alias,floor,daily_rate,monthly_rate)
 values(public.ma_guard(),property_id,'Cuarto','2',25,400) returning id into unit_id;
 perform public.ma_update_unit_v427(unit_id,'Cuarto Norte','3',30,500);
 assert (select alias='Cuarto Norte' and monthly_rate=500 from public.ma_units where id=unit_id);
 assert (select count(*)=3505 from public.ma_ledger);
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 begin perform public.ma_update_unit_v427(unit_id,'Cuarto ajeno','3',30,500);
  raise exception 'Se editaron datos de otra cuenta';
 exception when raise_exception then if sqlerrm<>'Cuarto o local no disponible' then raise;end if;end;
 begin perform public.ma_save_property_v427(property_id,'Edificio ajeno','Otro',2);
  raise exception 'Se editaron datos de otra cuenta';
 exception when raise_exception then if sqlerrm<>'Inmueble no disponible' then raise;end if;end;
 assert not has_function_privilege('anon','public.ma_save_property_v427(bigint,text,text,integer)','EXECUTE');
end $$;
rollback;
