create table fans(id serial primary key,email text unique not null,name text not null,pw text not null,admin boolean default false);
create table matches(id text primary key,state jsonb not null,due timestamptz default now());
create table balls(match text references matches,seq bigint,cycle int,data jsonb not null,line text,attempts int default 0,retry timestamptz default now(),primary key(match,seq));
create index pending on balls(retry,seq) where line is null;
create index by_cycle on balls(match,cycle,seq);
create table picks(match text,cycle int,innings int,over_no int,fan int references fans,bucket text check(bucket in ('0-5','6-10','11+')),points int,primary key(match,cycle,innings,over_no,fan));
create table messages(id serial primary key,match text,fan int references fans,body text,created timestamptz default now());
create table usage_log(at timestamptz default now(),kind text,input int,output int,ok boolean,ms int);
create index by_time on usage_log(at);
