"""Convert the RP SS SQLite export to reviewed, dated Markdown. Requires beautifulsoup4."""
import argparse
import datetime as dt
import json
from pathlib import Path
import re
import sqlite3
from bs4 import BeautifulSoup, NavigableString

def clean(value):
    return ' '.join(value.split())

def render(raw):
    soup = BeautifulSoup(raw, 'html.parser')
    for br in soup.find_all('br'):
        br.replace_with(' ')
    expected = re.sub(r'\s+', '', soup.get_text())
    pieces, checked = [], []
    def emit(text, prefix=''):
        text = clean(text)
        if text:
            pieces.append(prefix + text)
            checked.append(text)

    def visit(el):
        if isinstance(el, NavigableString):
            emit(str(el))
        elif el.name == 'table':
            rows = [[clean(td.get_text()) for td in tr.find_all(['td','th'])] for tr in el.find_all('tr')]
            assert all(len(row)==len(rows[0]) and all(row) for row in rows)
            # Keep adjacent cells on one line, one block per row even on older readers.
            for i,row in enumerate(rows):
                pieces.append(('### ' if not i else '') + '  ·  '.join(row))
                checked.extend(row)
        elif el.name in ('ol','ul'):
            for n,item in enumerate(el.find_all('li',recursive=False),1):
                emit(item.get_text(),str(n)+'. ' if el.name=='ol' else '- ')
        elif el.name in ('div','[document]'):
            for child in el.children:
                visit(child)
        else:
            emit(el.get_text(),'### ' if el.name in ('h2','h3') else '')
    visit(soup)
    assert expected==re.sub(r'\s+', '', ''.join(checked)) and '\ufffd' not in expected and expected
    return pieces

def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('x',encoding='utf8',newline='\n') as f:
        f.write((data if isinstance(data,str) else json.dumps(data,ensure_ascii=False,indent=2))+'\n')

parser=argparse.ArgumentParser()
parser.add_argument('source',type=Path)
parser.add_argument('destination',type=Path)
parser.add_argument('--year',required=True,type=int)
parser.add_argument('--quarter',required=True,type=int,choices=range(1,5))
parser.add_argument('--weeks',type=int,default=13,choices=[13,14])
args=parser.parse_args()
conn=sqlite3.connect(args.source.resolve().as_uri()+'?mode=ro',uri=True)
assert conn.execute('pragma integrity_check').fetchone()==('ok',)
params=(args.year,args.quarter)
intro,=conn.execute('select teks from ss1_mst where tahun=? and triwulan=?',params).fetchall()
weeks=conn.execute('select tgl,judul from ss0_mst where tahun=? and triwulan=? order by tgl',params).fetchall()
assert 0<len(weeks)<=args.weeks
base=dt.date.fromisoformat(weeks[0][0])
assert base.weekday()==5
edition_id=f'{args.year}-q{args.quarter}-std'
root=args.destination/edition_id
assert not root.exists(), 'Choose a fresh staging directory'
intro_blocks=render(intro[0])
save(root/'introduction.md','\n\n'.join(intro_blocks))
footers=[]
for i,(date,title) in enumerate(weeks):
    start=base+dt.timedelta(days=i*7)
    assert start.isoformat()==date
    unit=f'lesson-{i+1:02d}'
    daily=[]
    for j,key in enumerate('sabbath sunday monday tuesday wednesday thursday friday'.split()):
        day=(start+dt.timedelta(days=j)).isoformat()
        row=conn.execute('select minggu,isi,footer,triwulan from ss_mst where tgl=?',(day,)).fetchone()
        assert row and row[0]==i+1 and row[3]==args.quarter,day
        blocks=render(row[1])
        if row[2] and row[2] not in footers:
            footers.append(row[2])
        if j==0:
            assert blocks.pop(0)=='### '+clean(title)
            label=blocks.pop(0).removeprefix('### ')
            assert label.upper()=='SABAT PETANG'
        elif j==6 and blocks[0].lower().startswith('pendalaman:'):
            label='Pendalaman'
        else:
            label=blocks.pop(0)
            assert len(label)<=170,day
        assert blocks
        save(root/unit/(key+'.md'),'\n\n'.join(blocks))
        daily.append(dict(key=key,title=label,date=day,file=key+'.md'))
    save(root/unit/'lesson.json',dict(id=unit,title=title,startDate=date,endDate=day,readings=daily))
credits=[clean(tag.get_text()) for footer in footers for tag in BeautifulSoup(footer,'html.parser').find_all('center')]
save(root/'publication-notes.md','\n\n'.join(credits))
save(root/'edition.json',dict(id=edition_id,programId='adult-standard',locale='id',title='',description='',
    startDate=weeks[0][0],endDate=day,sourceName='RP SS',attribution='',rightsStatement='',publicationStatus='draft',
    introductionFile='introduction.md',publicationNotesFile='publication-notes.md',lessonCount=len(weeks),
    plannedLessons=args.weeks,partial=len(weeks)<args.weeks))
print(root,len(weeks),len(weeks)*7,day)
