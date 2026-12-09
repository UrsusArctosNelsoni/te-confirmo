insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('invitations','invitations',false,8000000,array['application/pdf','image/png','image/jpeg']);
create policy upload_invitations on storage.objects for insert to authenticated
with check(bucket_id='invitations' and (storage.foldername(name))[1]=auth.uid()::text);
create policy sign_invitations on storage.objects for select to authenticated
using(bucket_id='invitations' and (storage.foldername(name))[1]=auth.uid()::text);
