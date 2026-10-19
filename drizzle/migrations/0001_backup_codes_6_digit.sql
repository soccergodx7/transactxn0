DO $$
DECLARE src text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO src FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='generate_backup_codes' LIMIT 1;
  src := replace(src, 'FLOOR(RANDOM() * 9000000000 + 1000000000)::TEXT, 10,', 'FLOOR(RANDOM() * 900000 + 100000)::TEXT, 6,');
  EXECUTE src;
END $$;