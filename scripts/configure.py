from pathlib import Path
import secrets,base64
root=Path(__file__).resolve().parents[1];path=root/'.env'
if path.exists():raise SystemExit('.env already exists; refusing to overwrite secrets')
s=(root/'.env.example').read_text().replace('POSTGRES_PASSWORD=\n','POSTGRES_PASSWORD='+secrets.token_hex(24)+'\n').replace('DOCUMENT_KEY=\n','DOCUMENT_KEY='+base64.urlsafe_b64encode(secrets.token_bytes(32)).decode()+'\n');path.write_text(s);print('Created .env with unique local database password and encryption key. Keep a secure backup.')
