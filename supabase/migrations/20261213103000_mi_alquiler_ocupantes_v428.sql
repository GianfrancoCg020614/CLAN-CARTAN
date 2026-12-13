alter table public.ma_units add column observations text not null default ''
 check (char_length(observations)<=1000);

create table cc_internal.ma_unit_revision_v428 (
 id bigint generated always as identity primary key,
 reseller_id uuid not null,
 unit_id bigint not null,
 recorded_at timestamptz not null default now(),
 subject text not null check (subject in ('UNIDAD','OCUPANTE')),
 lease_id uuid,
 old_values jsonb not null,
 new_values jsonb not null,
 foreign key (unit_id,reseller_id) references public.ma_units(id,reseller_id)
);
alter table cc_internal.ma_unit_revision_v428 enable row level security;
revoke all on cc_internal.ma_unit_revision_v428 from public,anon,authenticated;
create index ma_unit_revision_owner_v428 on cc_internal.ma_unit_revision_v428(reseller_id,unit_id,id desc);

create table cc_internal.ma_lease_occupants (
 id uuid primary key default gen_random_uuid(),
 lease_id uuid not null,
 reseller_id uuid not null,
 full_name text not null check (char_length(full_name) between 2 and 160),
 document_type text not null check (document_type in ('DNI','CE','PASSPORT','CEDULA','OTHER')),
 document_number text,
 children integer not null default 0 check (children between 0 and 99),
 parks boolean not null default false,
 vehicle_type text,
 vehicle_plate text,
 created_at timestamptz not null default now(),
 foreign key (lease_id,reseller_id) references public.ma_leases(id,reseller_id),
 check (document_number is null or
  (document_type='DNI' and document_number ~ '^[0-9]{8}$') or
  (document_type<>'DNI' and char_length(document_number) between 4 and 40)),
 check (
  (vehicle_type is null and vehicle_plate is null and not parks) or
  (vehicle_type is not null and vehicle_plate is not null and
   vehicle_type in ('MOTO','MOTOCAR','AUTO','CAMIONETA','OTRO') and vehicle_plate ~ '^[A-Z0-9-]{3,12}$')
 )
);
alter table cc_internal.ma_lease_occupants enable row level security;
revoke all on cc_internal.ma_lease_occupants from public,anon,authenticated;
create unique index ma_lease_occupant_document_v428
 on cc_internal.ma_lease_occupants(lease_id,document_type,document_number);
create index ma_lease_occupants_owner_v428 on cc_internal.ma_lease_occupants(reseller_id,lease_id);

create function public.ma_occupants_v428(p_lease uuid)
returns table(id uuid,full_name text,document_type text,document_number text,children integer,parks boolean,
 vehicle_type text,vehicle_plate text)
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.ma_guard();
begin
 if not exists(select 1 from public.ma_leases l where l.id=p_lease and l.reseller_id=actor) then
  raise exception 'Contrato no disponible';
 end if;
 return query select o.id,o.full_name,o.document_type,o.document_number,o.children,o.parks,o.vehicle_type,o.vehicle_plate
 from cc_internal.ma_lease_occupants o where o.lease_id=p_lease and o.reseller_id=actor
 order by o.created_at,o.id;
end
$$;

create function public.ma_save_occupant_v428(p_id uuid,p_lease uuid,p_name text,p_document_type text,
 p_document_number text,p_children integer,p_parks boolean,p_vehicle_type text,p_vehicle_plate text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.ma_guard(); saved uuid; unit_ref bigint;
 before_row cc_internal.ma_lease_occupants%rowtype; after_row cc_internal.ma_lease_occupants%rowtype;
 doc text:=nullif(upper(btrim(p_document_number)),'');
 plate text:=nullif(upper(regexp_replace(btrim(p_vehicle_plate),' +','','g')),'');
begin
 select l.unit_id into unit_ref from public.ma_leases l where l.id=p_lease and l.reseller_id=actor
  and l.state='ACTIVE' for update;
 if not found then raise exception 'Contrato activo no disponible';end if;
 if p_id is null then
  insert into cc_internal.ma_lease_occupants(lease_id,reseller_id,full_name,document_type,document_number,
   children,parks,vehicle_type,vehicle_plate)
  values(p_lease,actor,btrim(p_name),p_document_type,doc,p_children,p_parks,nullif(p_vehicle_type,''),plate)
  returning id into saved;
 else
  select * into before_row from cc_internal.ma_lease_occupants
  where id=p_id and lease_id=p_lease and reseller_id=actor for update;
  if not found then raise exception 'Ocupante no disponible';end if;
  update cc_internal.ma_lease_occupants set full_name=btrim(p_name),document_type=p_document_type,
   document_number=doc,children=p_children,parks=p_parks,vehicle_type=nullif(p_vehicle_type,''),vehicle_plate=plate
  where id=p_id and lease_id=p_lease and reseller_id=actor
  returning * into after_row;
  saved:=after_row.id;
  if to_jsonb(before_row) is distinct from to_jsonb(after_row) then
   insert into cc_internal.ma_unit_revision_v428(reseller_id,unit_id,subject,lease_id,old_values,new_values)
   values(actor,unit_ref,'OCUPANTE',p_lease,
    to_jsonb(before_row)-array['id','reseller_id','lease_id','created_at'],
    to_jsonb(after_row)-array['id','reseller_id','lease_id','created_at']);
  end if;
 end if;
 return saved;
exception when unique_violation then
 raise exception 'Ese documento ya está registrado en este contrato';
end
$$;

create function public.ma_update_unit_v428(p_unit bigint,p_kind text,p_alias text,p_floor text,p_daily numeric,p_monthly numeric,p_observations text)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.ma_guard(); previous_kind text; next_serial integer;
begin
 if char_length(coalesce(p_observations,''))>1000 then raise exception 'Las observaciones admiten hasta 1000 caracteres';end if;
 if p_kind is null or p_kind not in ('HABITACION','LOCAL') then raise exception 'Tipo de unidad inválido';end if;
 -- Mantener el mismo orden de bloqueo que el registro de unidades.
 perform 1 from public.ma_accounts where user_id=actor for update;
 select kind into previous_kind from public.ma_units where id=p_unit and reseller_id=actor for update;
 if not found then raise exception 'Cuarto o local no disponible';end if;
 if char_length(btrim(coalesce(p_alias,''))) not between 1 and 120 or char_length(coalesce(p_floor,''))>40
  or p_daily is null or p_monthly is null or p_daily<0 or p_monthly<0
  or (p_daily=0 and p_monthly=0) or greatest(p_daily,p_monthly)>100000
  or p_daily<>round(p_daily,2) or p_monthly<>round(p_monthly,2) then
  raise exception 'Indica un alias y tarifas válidas';
 end if;
 if previous_kind<>p_kind then
  select coalesce(max(serial),0)+1 into next_serial from public.ma_units where reseller_id=actor and kind=p_kind;
 end if;
 update public.ma_units set kind=p_kind,serial=coalesce(next_serial,serial),alias=btrim(p_alias),
  floor=btrim(coalesce(p_floor,'')),daily_rate=p_daily,monthly_rate=p_monthly,
  observations=btrim(coalesce(p_observations,'')) where id=p_unit and reseller_id=actor;
 return p_unit;
end
$$;
create function cc_internal.ma_unit_record_revision_v428()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if to_jsonb(old) is distinct from to_jsonb(new) then
  insert into cc_internal.ma_unit_revision_v428(reseller_id,unit_id,subject,old_values,new_values)
  values(new.reseller_id,new.id,'UNIDAD',
   to_jsonb(old)-array['reseller_id','id','created_at'],
   to_jsonb(new)-array['reseller_id','id','created_at']);
 end if;
 return new;
end
$$;
revoke all on function cc_internal.ma_unit_record_revision_v428() from public,anon,authenticated;
create trigger ma_unit_record_revision_v428 after update on public.ma_units
 for each row execute function cc_internal.ma_unit_record_revision_v428();

create function public.ma_add_unit_v428(p_property bigint,p_kind text,p_alias text,p_floor text,
 p_daily numeric,p_monthly numeric,p_observations text)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.ma_guard(); saved bigint;
begin
 saved:=public.ma_add_unit(p_property,p_kind,p_alias,p_floor,p_daily,p_monthly);
 if btrim(coalesce(p_observations,''))<>'' then
  update public.ma_units set observations=btrim(p_observations) where id=saved and reseller_id=actor;
 end if;
 return saved;
end
$$;

create function public.ma_unit_revisions_v428(p_unit bigint,p_before bigint default null)
returns table(id bigint,recorded_at timestamptz,subject text,old_values jsonb,new_values jsonb)
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.ma_guard();
begin
 if not exists(select 1 from public.ma_units u where u.id=p_unit and u.reseller_id=actor) then
  raise exception 'Habitación o local no disponible';
 end if;
 return query select r.id,r.recorded_at,r.subject,r.old_values,r.new_values
 from cc_internal.ma_unit_revision_v428 r where r.reseller_id=actor and r.unit_id=p_unit
  and (p_before is null or r.id<p_before) order by r.id desc limit 21;
end
$$;

revoke all on function public.ma_occupants_v428(uuid),
 public.ma_save_occupant_v428(uuid,uuid,text,text,text,integer,boolean,text,text),
 public.ma_update_unit_v428(bigint,text,text,text,numeric,numeric,text),
 public.ma_add_unit_v428(bigint,text,text,text,numeric,numeric,text),
 public.ma_unit_revisions_v428(bigint,bigint) from public,anon,authenticated;
grant execute on function public.ma_occupants_v428(uuid),
 public.ma_save_occupant_v428(uuid,uuid,text,text,text,integer,boolean,text,text),
 public.ma_update_unit_v428(bigint,text,text,text,numeric,numeric,text),
 public.ma_add_unit_v428(bigint,text,text,text,numeric,numeric,text),
 public.ma_unit_revisions_v428(bigint,bigint) to authenticated;
