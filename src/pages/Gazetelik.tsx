
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownWideNarrow, ArrowRight, ArrowUpRight, Bookmark, BookOpen, Check, ChevronDown, CircleHelp, FileText, FolderOpen, Grid2X2, Layers2, Link, List, Menu, Plus, Search, SlidersHorizontal, Upload, X } from 'lucide-react'
import { allPapers, categories, displayDate, readShared, writePaper } from '../lib/archive'
import type { Paper } from '../lib/archive'
import { ArchiveArt, BrandMark } from '../components/Artwork'
import Modal from '../components/Modal'
import ShareForm from '../components/ShareForm'
import PaperDetail from '../components/PaperDetail'
import { useFileUrl } from '../lib/useFileUrl'

type Page = 'home'|'archive'|'saved'
const navs: {page:Page;name:string;hash:string}[] = [{page:'home',name:'Ana Sayfa',hash:'anasayfa'},{page:'archive',name:'Yayın Arşivi',hash:'arsiv'},{page:'saved',name:'Kaydedilenler',hash:'kaydedilenler'}]

function pageFromHash(): Page {
  return navs.find(n=>'#'+n.hash===location.hash)?.page || 'home'
}

function PaperCard({p,onOpen,onSave}:{p:Paper;onOpen:()=>void;onSave:()=>void}) {
  const img=useFileUrl(p.file?.type.startsWith('image/')?p.file:undefined)
  return <article className="paper-card"><button onClick={onOpen} className="card-open"><div className={'card-cover '+(img?'with-image':'')}>{img?<img src={img} loading="lazy" alt=""/>:<><FileText size={40} strokeWidth={1.1}/><span>{p.url?'YAYIN BAĞLANTISI':'PDF BELGESİ'}</span></>}</div><div className="card-body"><span className="category-chip">{p.category}</span><h3>{p.title}</h3><time>{displayDate(p.date)}</time></div></button><button onClick={onSave} className={'card-bookmark icon-button '+(p.saved?'saved':'')} aria-label={p.saved?'Kaydedilenlerden çıkar':'Yayını kaydet'} title={p.saved?'Kaydedilenlerden çıkar':'Yayını kaydet'}><Bookmark size={17} fill={p.saved?'currentColor':'none'}/></button></article>
}

export default function Gazetelik() {
  const [page,setPage]=useState<Page>(pageFromHash)
  const [papers,setPapers]=useState<Paper[]>([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState(false)
  const [share,setShare]=useState(false)
  const [help,setHelp]=useState(false)
  const [menu,setMenu]=useState(false)
  const [q,setQ]=useState('')
  const [category,setCategory]=useState('all')
  const [sort,setSort]=useState('new')
  const [layout,setLayout]=useState<'grid'|'list'>(()=>{try{return localStorage.getItem('gazetelik-view')==='list'?'list':'grid'}catch{return 'grid'}})
  const [selected,setSelected]=useState<string|null>(null)
  const [incoming,setIncoming]=useState<Paper|null>(()=>readShared())
  const [toast,setToast]=useState('')
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null)

  function notify(s:string) {
    setToast(s)
    if(timer.current)clearTimeout(timer.current)
    timer.current=setTimeout(()=>setToast(''),4200)
  }

  useEffect(()=>{
    let active=true
    allPapers().then(p=>{if(active)setPapers(p)}).catch(()=>{if(active)setLoadError(true)}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[])

  useEffect(()=>{
    const route=()=>{
      setPage(pageFromHash())
      setMenu(false)
      setQ('')
      setCategory('all')
      setSelected(null)
      setIncoming(readShared())
      window.scrollTo({top:0,behavior:'instant'})
    }
    window.addEventListener('hashchange',route)
    return()=>window.removeEventListener('hashchange',route)
  },[])

  useEffect(()=>{
    document.title=page==='home'?'Hakikatname — Dijital Yayın Arşivi':`${page==='saved'?'Kaydedilenler':'Yayın Arşivi'} — Hakikatname`
  },[page])

  const collection=useMemo(()=>papers.filter(p=>page!=='saved'||p.saved),[papers,page])
  const filtered=useMemo(()=>collection.filter(p=>(category==='all'||p.category===category)&&`${p.title} ${p.note}`.toLocaleLowerCase('tr-TR').includes(q.trim().toLocaleLowerCase('tr-TR'))).sort((a,b)=>sort==='az'?a.title.localeCompare(b.title,'tr'):sort==='old'?a.date.localeCompare(b.date)||a.created-b.created:b.date.localeCompare(a.date)||b.created-a.created),[collection,q,category,sort])
  const current=incoming || papers.find(p=>p.id===selected)
  async function update(p:Paper) {
    await writePaper(p)
    setPapers(ps=>[p,...ps.filter(x=>x.id!==p.id)])
  }

  async function bookmark(p:Paper) {
    try {
      await update({...p,saved:!p.saved})
      notify(p.saved?'Yayın kaydedilenlerden çıkarıldı.':'Yayın kaydedilenlere eklendi.')
    } catch {
      notify('Değişiklik kaydedilemedi. Lütfen tekrar dene.')
    }
  }

  function changeLayout(v:'grid'|'list') {
    setLayout(v)
    try{localStorage.setItem('gazetelik-view',v)}catch{}
  }

  function navigate(p:Page) {
    location.hash=navs.find(n=>n.page===p)!.hash
    setMenu(false)
  }

  function closeDetail() {
    setSelected(null)
    setIncoming(null)
    if(location.hash.startsWith('#gazete?'))history.replaceState(null,'',location.pathname+location.search)
  }

  const isSaved=page==='saved',isFiltered=!!q.trim()||category!=='all'

  return <div className="site">
    <a className="skip-link" href="#collection">Yayın arşivine geç</a>
    <header className="site-header">
      <div className="shell header-inner">
        <a className="brand" href="#anasayfa" aria-label="Hakikatname ana sayfa"><BrandMark/><span>Hakikatname</span></a>
        <nav className="desktop-nav" aria-label="Ana gezinme">
          {navs.map(n=><a key={n.page} href={'#'+n.hash} aria-current={page===n.page?'page':undefined} className={page===n.page?'active':''}>{n.name}</a>)}
        </nav>
        <div className="header-actions">
          <button className="button primary header-share" onClick={()=>setShare(true)}><Plus size={18}/><span>Yayın Ekle</span></button>
          <button className="mobile-menu icon-button" onClick={()=>setMenu(!menu)} aria-expanded={menu} aria-label="Gezinme menüsü">{menu?<X size={21}/>:<Menu size={21}/>}</button>
        </div>
      </div>
      {menu&&<nav className="mobile-nav" aria-label="Mobil gezinme">{navs.map(n=><a key={n.page} className={page===n.page?'active':''} onClick={()=>setMenu(false)} href={'#'+n.hash}>{n.name}<ArrowUpRight size={15}/></a>)}</nav>}
    </header>

    <main className="shell main-content">
      {page==='home'&&<section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line"/>HAFTALIK DİJİTAL YAYIN</div>
          <h1>Gerçeğin izinde,<br/><em>fikirlerin yanında.</em></h1>
          <p>Yayınları keşfet, kendi arşivini oluştur ve paylaş.<br className="desktop-break"/> Fikirlerin ve haberlerin izini sür.</p>
          <div className="hero-actions">
            <button className="button primary" onClick={()=>setShare(true)}><Plus size={18}/>Yayın Ekle</button>
            <a className="button secondary" href="#arsiv">Arşivi Keşfet<ArrowUpRight size={17}/></a>
          </div>
        </div>
        <div className="hero-art"><img src="/images/newspaper-engraving.webp" alt="Hakikatname dijital yayın arşivi" fetchPriority="high"/></div>
      </section>}

      <section id="collection" className={'collection '+(page!=='home'?'standalone':'')} aria-labelledby="collection-title">
        {page!=='home'&&<div className="breadcrumb"><a href="#anasayfa">Ana Sayfa</a><span>/</span>{isSaved?'Kaydedilenler':'Yayın Arşivi'}</div>}
        <div className="collection-top">
          <div className="collection-title"><h2 id="collection-title">{isSaved?'Kaydedilenler':'Yayın Arşivi'}</h2><span className="count-badge">{collection.length} yayın</span></div>
          <div className="view-toggle" aria-label="Görünüm seçimi">
            <button className={layout==='grid'?'active':''} aria-pressed={layout==='grid'} aria-label="Izgara görünümü" title="Izgara görünümü" onClick={()=>changeLayout('grid')}><Grid2X2 size={17}/></button>
            <button className={layout==='list'?'active':''} aria-pressed={layout==='list'} aria-label="Liste görünümü" title="Liste görünümü" onClick={()=>changeLayout('list')}><List size={18}/></button>
          </div>
        </div>
        {page!=='home'&&<p className="section-intro">{isSaved?'Daha sonra okumak için ayırdığın yayınlar bir arada.':'Eklediğin yayınlara göz at ve arşivinde ara.'}</p>}
        <div className="filter-bar">
          <div className="search-field"><Search size={18}/><input type="search" aria-label="Yayın ara" placeholder="Yayın ara…" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button aria-label="Aramayı temizle" onClick={()=>setQ('')}><X size={15}/></button>}</div>
          <div className="select-wrap category-select"><SlidersHorizontal size={16}/><select aria-label="Kategoriye göre filtrele" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Tüm kategoriler</option>{categories.map(c=><option key={c}>{c}</option>)}</select><ChevronDown size={14}/></div>
          <div className="select-wrap sort-select"><ArrowDownWideNarrow size={17}/><select aria-label="Yayınları sırala" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">En yeni</option><option value="old">En eski</option><option value="az">Ada göre (A–Z)</option></select><ChevronDown size={14}/></div>
        </div>
        {loading?<div className="empty-state"><span className="loading-dot"/>Arşiv açılıyor…</div>:loadError?<div className="empty-state"><FolderOpen size={30}/><h3>Arşive erişilemedi</h3><p>Tarayıcının site verilerine izin verdiğinden emin ol.</p><button className="empty-action" onClick={()=>location.reload()}>Tekrar dene<ArrowRight size={15}/></button></div>:filtered.length?<div className={'paper-collection '+layout}>{filtered.map(p=><PaperCard key={p.id} p={p} onOpen={()=>setSelected(p.id)} onSave={()=>bookmark(p)}/>)}</div>:<div className="empty-state">{isFiltered?<div className="empty-icon"><Search size={30} strokeWidth={1.3}/></div>:isSaved?<div className="empty-icon"><Bookmark size={33} strokeWidth={1.3}/></div>:<ArchiveArt/>}<h3>{isFiltered?'Eşleşen yayın bulunamadı':isSaved?'Henüz kaydedilmiş yayın yok':'Arşivin ilk yayını seni bekliyor'}</h3><p>{isFiltered?'Başka bir arama yapabilir veya filtreleri temizleyebilirsin.':isSaved?'Yayınlardaki yer imi simgesine dokunarak okuma listeni oluştur.':'Henüz yayın eklenmedi. İlk yayını ekleyerek arşivi başlat.'}</p><button className="empty-action" onClick={()=>{if(isFiltered){setQ('');setCategory('all')}else if(isSaved)navigate('archive');else setShare(true)}}>{isFiltered?<X size={15}/>:isSaved?<BookOpen size={15}/>:<Plus size={16}/>} {isFiltered?'Filtreleri temizle':isSaved?'Arşivi keşfet':'İlk yayını ekle'}<ArrowRight size={15}/></button></div>}
      </section>
    </main>

    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-identity"><a className="brand footer-brand" href="#anasayfa"><BrandMark size={23}/><span>Hakikatname</span></a><span className="footer-separator"/><span>Gerçeğin izinde.</span></div>
        <div className="footer-links"><button onClick={()=>setHelp(true)}><CircleHelp size={14}/>Nasıl çalışır?</button><span>© {new Date().getFullYear()} Hakikatname</span></div>
      </div>
    </footer>

    {share&&<ShareForm onClose={()=>setShare(false)} onAdd={async p=>{await update(p);setShare(false);setQ('');setCategory('all');if(page==='saved')navigate('archive');notify('Yayın arşive eklendi.')}}/>}
    {current&&<PaperDetail key={current.id} paper={current} incoming={!!incoming} onClose={closeDetail} notify={notify} onSave={()=>bookmark(current)} onDelete={async()=>{await writePaper(current.id);setPapers(ps=>ps.filter(p=>p.id!==current.id));closeDetail();notify('Yayın arşivden kaldırıldı.')}} onImport={async()=>{const existing=papers.find(p=>p.url===current.url&&p.title===current.title);if(!existing)await update(current);closeDetail();setSelected(existing?.id||current.id);notify(existing?'Bu yayın zaten arşivinde.':'Paylaşılan yayın arşive eklendi.')}}/>}
    {help&&<Modal title="Hakikatname nasıl çalışır?" eyebrow="KISA REHBER" onClose={()=>setHelp(false)}>
      <p className="modal-intro">Dijital yayın arşivin, tek bir yerde.</p>
      <div className="help-steps">
        {[{icon:Upload,title:'Yayınını ekle',text:'PDF veya görsel yükle ya da bir yayın bağlantısı ekle. Yayın başlığını, kategorisini ve tarihini belirt.'},{icon:Layers2,title:'Arşivini düzenle',text:'Yayınlarını ara, kategoriye göre filtrele ve tarihe göre sırala. Yer imiyle okumak istediklerini kaydet.'},{icon:Link,title:'Başkalarıyla paylaş',text:'Bir yayını açıp Paylaş’a tıkla. Bağlantılı yayınları özel bir bağlantıyla, yüklediğin yayınları dosya olarak gönder.'}].map(({icon:Icon,title,text},i)=><div key={title}><span className="help-icon"><Icon size={20}/></span><section><h3>{i+1}. {title}</h3><p>{text}</p></section></div>)}
      </div>
      <div className="info-box"><Bookmark size={18}/><p>Arşivin yalnızca bu cihazın tarayıcısında saklanır. Tarayıcı verilerini silmek kayıtlarını kaldırır. Yalnızca paylaşım hakkına sahip olduğun yayınları ekle.</p></div>
      <button className="button primary help-done" onClick={()=>setHelp(false)}>Anladım<Check size={16}/></button>
    </Modal>}
    {toast&&<div className="toast" role="status"><Check size={17}/>{toast}<button aria-label="Bildirimi kapat" onClick={()=>setToast('')}><X size={15}/></button></div>}
  </div>
}
