-- Keep sales on SaddleUp: phone numbers and email addresses typed into messages are replaced with
-- "[contact info hidden]" before the message is saved, so they never reach the other person (or the
-- email/text alerts, which read the saved message). Messages from SaddleUp admins are left alone.
-- has_contact_info marks messages that had contact details (hidden, or sent before this filter), for
-- the admin Messages page.

alter table messages add column if not exists has_contact_info boolean not null default false;

create or replace function hide_contact_in_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cleaned text := new.body;
begin
  if exists (select 1 from profiles where id = new.sender_id and is_admin) then
    return new;
  end if;

  -- Email addresses, including "name at gmail dot com".
  cleaned := regexp_replace(cleaned, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[contact info hidden]', 'g');
  cleaned := regexp_replace(
    cleaned,
    '[A-Za-z0-9._%+-]+\s*(\(at\)|\[at\]|\sat\s)\s*[A-Za-z0-9-]+\s*(\.|\(dot\)|\[dot\]|\sdot\s)\s*(com|net|org|edu|us|co)\M',
    '[contact info hidden]',
    'gi'
  );
  -- US phone numbers: 484-680-5356, (484) 680 5356, 484.680.5356, 4846805356, +1 484 680 5356.
  cleaned := regexp_replace(
    cleaned,
    '(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}',
    '[contact info hidden]',
    'g'
  );

  if cleaned is distinct from new.body then
    new.body := cleaned;
    new.has_contact_info := true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_hide_contact_in_message on messages;
create trigger trg_hide_contact_in_message
  before insert or update of body on messages
  for each row execute function hide_contact_in_message();

-- Mark earlier messages that shared contact details (left as they were: they've already been read).
update messages set has_contact_info = true
where not has_contact_info
  and (body ~ '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
    or body ~* '[A-Za-z0-9._%+-]+\s*(\(at\)|\[at\]|\sat\s)\s*[A-Za-z0-9-]+\s*(\.|\(dot\)|\[dot\]|\sdot\s)\s*(com|net|org|edu|us|co)\M'
    or body ~ '(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}')
  and not exists (select 1 from profiles p where p.id = messages.sender_id and p.is_admin);
