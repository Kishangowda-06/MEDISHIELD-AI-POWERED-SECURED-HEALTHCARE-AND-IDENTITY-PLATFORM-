from alembic import op
import sqlalchemy as sa
revision='0002'
down_revision='0001'
def upgrade():
    op.create_table('mobile_logins',sa.Column('number',sa.String(16),primary_key=True),sa.Column('user_id',sa.Integer,sa.ForeignKey('users.id'),unique=True,nullable=False))
    op.create_table('facility_ids',sa.Column('reference',sa.String(80),primary_key=True),sa.Column('institution',sa.Integer,sa.ForeignKey('institutions.id'),unique=True,nullable=False))
def downgrade():
    op.drop_table('facility_ids')
    op.drop_table('mobile_logins')
