"""Provision the local platform owner once. No shipped credentials."""
from getpass import getpass
import secrets
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from .main import User, Institution, FacilityID, audit, engine, DB_URL, email_ok, password_ok, ph, facility_ref, PROD

def setup():
    if PROD or not DB_URL.startswith('sqlite'):
        raise SystemExit('Local setup is disabled in production.')
    with Session(engine) as s:
        if s.scalar(select(User.id).where(User.role=='security_admin')):
            return
        print('MediShield local prototype. Use fictional information only.')
        print('Create your platform operator. Use Administrator on the login page.')
        while True:
            try:
                email=email_ok(input('Operator email: '))
                password=getpass('Operator password (12-128 characters): ')
                password_ok(password)
                if password!=getpass('Confirm password: '):
                    print('Passwords do not match.')
                    continue
                if s.scalar(select(User.id).where(User.email==email)):
                    print('Choose an unused email.')
                    continue
                break
            except HTTPException as exc:
                print(exc.detail)
        u=User(name='Platform operator',email=email,password=ph.hash(password),
               active=1,verified=1,approved=1,role='security_admin',
               public_id='MS-'+secrets.token_hex(8).upper())
        s.add(u)
        s.flush()
        audit(s,u,'local_operator_created')
        print('Set up the first fictional hospital for testing. This is a local directory only.')
        name=input('Hospital name (leave empty to add later): ').strip()
        if name:
            while True:
                try:
                    ref=facility_ref(input('Fictional hospital ID (for example TEST-001): '))
                    if not s.get(FacilityID,ref):
                        break
                    print('Choose an unused ID.')
                except HTTPException as exc:
                    print(exc.detail)
            inst=Institution(name=name[:150],location='Local simulation',kind='hospital',verified=1,
                             details='{"verification":"Fictional local institution"}')
            s.add(inst)
            s.flush()
            s.add(FacilityID(reference=ref,institution=inst.id))
            audit(s,u,'local_institution_created',inst.id)
            print('Administrator registration ID:',ref)
        s.commit()
        print('Operator created. Approve registered administrators under Users.')

if __name__=='__main__':
    setup()
