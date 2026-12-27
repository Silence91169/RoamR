-- Local stack only: lets the database wake the jobs function.
select vault.create_secret('http://kong:8000/functions/v1/jobs', 'jobs_url') where not exists (select 1 from vault.secrets where name = 'jobs_url');
select vault.create_secret('local-jobs-secret', 'jobs_secret') where not exists (select 1 from vault.secrets where name = 'jobs_secret');
