alter table public.ma_properties add column room_count integer check (room_count between 0 and 1000);

create function public.ma_save_property_v427(p_id bigint,p_name text,p_address text,p_rooms integer)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.ma_guard(); property_id bigint:=p_id;
begin
 if char_length(btrim(coalesce(p_name,''))) not between 2 and 120
  or char_length(coalesce(p_address,''))>250 or p_rooms is null or p_rooms not between 0 and 1000 then
  raise exception 'Indica nombre, dirección y una cantidad válida de cuartos';
 end if;
 if property_id is null then property_id:=public.ma_add_property(p_name,p_address); end if;
 update public.ma_properties set name=btrim(p_name),address=btrim(coalesce(p_address,'')),room_count=p_rooms
 where id=property_id and reseller_id=actor;
 if not found then raise exception 'Inmueble no disponible';end if;
 return property_id;
end
$$;

create function public.ma_update_unit_v427(p_unit bigint,p_alias text,p_floor text,p_daily numeric,p_monthly numeric)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.ma_guard();
begin
 if char_length(btrim(coalesce(p_alias,''))) not between 1 and 120 or char_length(coalesce(p_floor,''))>40
  or p_daily is null or p_monthly is null or p_daily<0 or p_monthly<0
  or (p_daily=0 and p_monthly=0) or greatest(p_daily,p_monthly)>100000
  or p_daily<>round(p_daily,2) or p_monthly<>round(p_monthly,2) then
  raise exception 'Indica un alias y tarifas válidas';
 end if;
 update public.ma_units set alias=btrim(p_alias),floor=btrim(coalesce(p_floor,'')),daily_rate=p_daily,monthly_rate=p_monthly
 where id=p_unit and reseller_id=actor;
 if not found then raise exception 'Cuarto o local no disponible';end if;
 return p_unit;
end
$$;
revoke all on function public.ma_save_property_v427(bigint,text,text,integer),
 public.ma_update_unit_v427(bigint,text,text,numeric,numeric) from public,anon,authenticated;
grant execute on function public.ma_save_property_v427(bigint,text,text,integer),
 public.ma_update_unit_v427(bigint,text,text,numeric,numeric) to authenticated;
