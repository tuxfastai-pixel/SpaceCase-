CREATE TABLE school_contacts.staff_profiles (
 owner_person_id text PRIMARY KEY, revision integer NOT NULL CHECK(revision>0),
 display_name text NOT NULL CHECK(length(display_name) BETWEEN 1 AND 120),
 jpeg bytea CHECK(jpeg IS NULL OR octet_length(jpeg) BETWEEN 1 AND 102400),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE school_board.messages ADD COLUMN sender_identity jsonb CHECK(sender_identity IS NULL OR jsonb_typeof(sender_identity)='object');
ALTER TABLE school_board.notices ADD COLUMN sender_identity jsonb CHECK(sender_identity IS NULL OR jsonb_typeof(sender_identity)='object');
REVOKE ALL ON school_contacts.staff_profiles FROM PUBLIC;
DO U&'BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=''spacecase_runtime'') THEN
 GRANT SELECT,INSERT,UPDATE ON school_contacts.staff_profiles TO spacecase_runtime\003B
 END IF\003B END\003B';
CREATE TABLE school_contacts.staff_profile_events(id uuid PRIMARY KEY,owner_person_id text NOT NULL,revision integer NOT NULL,action text NOT NULL CHECK(action IN ('SHARE','REMOVE')),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(owner_person_id,revision));
REVOKE ALL ON school_contacts.staff_profile_events FROM PUBLIC;
DO U&'BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=''spacecase_runtime'') THEN GRANT SELECT,INSERT ON school_contacts.staff_profile_events TO spacecase_runtime\003B END IF\003B END\003B';
