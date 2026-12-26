export const museumCollections = [
  { id:'indus', title:'Ancient India & Indus Valley Civilization', period:'c. 3300–1300 BCE', region:'West', category:'Sculpture', image:'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1200&q=82', description:'Cities, seals, terracottas and objects associated with one of the world’s earliest urban cultures.' },
  { id:'mauryan-gupta', title:'Mauryan and Gupta Empire', period:'c. 322 BCE–550 CE', region:'North', category:'Sculpture', image:'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Sarnath_capital.jpg/1200px-Sarnath_capital.jpg', description:'Imperial sculpture, inscriptions and the artistic traditions of early Indian empires.' },
  { id:'mughal', title:'Mughal Art & Architecture', period:'16th–19th centuries', region:'North', category:'Painting', image:'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=82', description:'Court painting, manuscripts and architectural traditions shaped by Mughal ateliers.' },
  { id:'stone', title:'Sculptures and Stone Carvings', period:'Ancient–Medieval', region:'South', category:'Sculpture', image:'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Nataraja01.jpg/1200px-Nataraja01.jpg', description:'Sacred and royal sculpture carved in stone across major Indian traditions.' },
  { id:'coins', title:'Ancient Coins and Currency', period:'6th century BCE onward', region:'East', category:'Coins', image:'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Indian_coins.jpg/1200px-Indian_coins.jpg', description:'Punch-marked, imperial and regional coins that trace trade and political history.' },
  { id:'manuscripts', title:'Manuscripts and Historical Documents', period:'Ancient–Modern', region:'Northeast', category:'Manuscript', image:'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=82', description:'Palm-leaf, paper and archival records preserving literature, learning and governance.' },
  { id:'paintings', title:'Traditional Paintings and Miniature Art', period:'Medieval–Modern', region:'West', category:'Painting', image:'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=1200&q=82', description:'Court miniatures and regional painting traditions made for patrons and community memory.' },
  { id:'textiles', title:'Textiles and Traditional Clothing', period:'Historical–Contemporary', region:'South', category:'Textile', image:'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=82', description:'Woven cloth, dress traditions and regional techniques of colour and pattern.' },
  { id:'armoury', title:'Weapons and Royal Armoury', period:'Medieval–Modern', region:'North', category:'Sculpture', image:'https://images.unsplash.com/photo-1564399579883-451a5d44ec08?auto=format&fit=crop&w=1200&q=82', description:'Historic arms and ceremonial objects associated with royal and regional traditions.' },
  { id:'temples', title:'Temple Architecture and Sacred Art', period:'Ancient–Medieval', region:'South', category:'Architecture', image:'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=82', description:'Sacred architecture, carvings and sculptures across India’s temple-building traditions.' },
  { id:'folk', title:'Folk Art and Handicrafts', period:'Historical–Contemporary', region:'East', category:'Painting', image:'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=1200&q=82', description:'Community-made paintings, clay, textile and craft traditions passed across generations.' },
  { id:'music', title:'Musical Instruments and Performing Arts', period:'Ancient–Modern', region:'West', category:'Textile', image:'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=1200&q=82', description:'Musical instruments and performance traditions associated with courts and communities.' }
];

export const museumExhibits = [
  {
    id:'lion-capital', title:'Lion Capital of Ashoka', hindi:'अशोक का सिंह राजधानी', period:'Mauryan', date:'c. 250 BCE', category:'Sculpture', region:'North', material:'Polished sandstone', origin:'Sarnath, Uttar Pradesh',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Sarnath_capital.jpg/1200px-Sarnath_capital.jpg',
    description:'A polished sandstone capital originally associated with one of Ashoka’s pillars. Four lions stand back-to-back above a drum with carved animals and a lotus.',
    significance:'The form became an important symbol of the Indian Republic. It is also an example of Mauryan court sculpture and the use of inscriptions in public authority.',
    credit:'Sarnath Museum / Wikimedia Commons', sourceName:'Sarnath Museum', sourceUrl:'https://sarnathmuseum.gov.in/',
    accent:'#FFD84D', related:['sanchi','nataraja','coins']
  },
  {
    id:'nataraja', title:'Chola Bronze Nataraja', hindi:'नटराज', period:'Medieval', date:'c. 10th–12th centuries', category:'Sculpture', region:'South', material:'Bronze', origin:'Tamil Nadu',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Nataraja01.jpg/1200px-Nataraja01.jpg',
    description:'A cast bronze representation of Shiva in the Nataraja form, associated with Chola-period metalworking traditions in Tamil Nadu.',
    significance:'The figure communicates Shiva’s role as cosmic dancer. It is important for understanding South Indian temple ritual, bronze casting and devotional iconography.',
    credit:'Metropolitan Museum of Art / Wikimedia Commons', sourceName:'National Portal of India', sourceUrl:'https://www.india.gov.in/',
    accent:'#DCA85A', related:['lion-capital','temple','ajanta']
  },
  {
    id:'sanchi', title:'Great Stupa, Sanchi', hindi:'साँची स्तूप', period:'Ancient', date:'3rd century BCE onward', category:'Architecture', region:'Central', material:'Stone and brick', origin:'Sanchi, Madhya Pradesh',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Sanchi_Stupa_from_Eastern_gate,_Madhya_Pradesh.jpg/1200px-Sanchi_Stupa_from_Eastern_gate,_Madhya_Pradesh.jpg',
    description:'The Sanchi complex preserves Buddhist stupas and gateways with sculptural narratives that developed over several centuries.',
    significance:'Sanchi is a major archaeological and living religious site. Its gateways and reliefs reveal early Buddhist visual language and the patronage of different communities.',
    credit:'ASI / Wikimedia Commons', sourceName:'Archaeological Survey of India', sourceUrl:'https://asi.nic.in/',
    accent:'#A9C3A1', related:['lion-capital','ajanta','coins']
  },
  {
    id:'ajanta', title:'Ajanta Cave Paintings', hindi:'अजंता चित्रकला', period:'Ancient', date:'c. 2nd century BCE–5th century CE', category:'Painting', region:'West', material:'Pigment on rock-cut plaster', origin:'Maharashtra',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Ajanta_Caves_01.jpg/1200px-Ajanta_Caves_01.jpg',
    description:'Rock-cut Buddhist caves containing murals and sculpture associated with several phases of patronage.',
    significance:'The paintings are important evidence of early Indian narrative art, monastic life, courtly experience and the adaptation of pigment to architecture.',
    credit:'ASI / Wikimedia Commons', sourceName:'UNESCO World Heritage Centre', sourceUrl:'https://whc.unesco.org/',
    accent:'#BE795C', related:['sanchi','nataraja','miniature']
  },
  {
    id:'miniature', title:'Mughal Miniature Painting', hindi:'मुग़ल लघुचित्र', period:'Medieval', date:'16th–19th centuries', category:'Painting', region:'North', material:'Opaque pigments on paper', origin:'North Indian court ateliers',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Baburnama1.jpg/1000px-Baburnama1.jpg',
    description:'Illustrated manuscripts and court albums produced in Mughal and associated regional ateliers across several centuries.',
    significance:'Miniature painting documents court life, literature, natural history and imperial visual culture while reflecting exchanges among artists and traditions.',
    credit:'Victoria and Albert Museum / Wikimedia Commons', sourceName:'Victoria and Albert Museum', sourceUrl:'https://www.vam.ac.uk/',
    accent:'#B38C55', related:['temple','textile','ajanta']
  },
  {
    id:'coins', title:'Ancient Indian Coins', hindi:'प्राचीन भारतीय सिक्के', period:'Ancient', date:'c. 6th century BCE onward', category:'Coins', region:'East', material:'Metal alloys', origin:'Multiple regions of India',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Indian_coins.jpg/1200px-Indian_coins.jpg',
    description:'A broad category of punch-marked and later coin traditions used in regional kingdoms and trade networks.',
    significance:'Coins provide evidence of rulers, scripts, symbols and commerce. Specific attributions vary and should be dated by catalogue or museum records.',
    credit:'Museum collection / Wikimedia Commons', sourceName:'National Museum, New Delhi', sourceUrl:'https://nationalmuseumindia.gov.in/',
    accent:'#C8A35A', related:['lion-capital','sanchi','miniature']
  },
  {
    id:'temple', title:'South Indian Stone Sculpture', hindi:'दक्षिण भारतीय शिल्प', period:'Medieval', date:'c. 7th–13th centuries', category:'Sculpture', region:'South', material:'Stone', origin:'South India',
    image:'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/A_South_Indian_temple.jpg/1200px-A_South_Indian_temple.jpg',
    description:'Stone sculpture in temple contexts developed through Pallava, Chola and other South Indian artistic traditions.',
    significance:'These works demonstrate the close relationship between sacred architecture, ritual movement and regional devotional practice.',
    credit:'Institutional image archive / Wikimedia Commons', sourceName:'Archaeological Survey of India', sourceUrl:'https://asi.nic.in/',
    accent:'#7E9FA4', related:['nataraja','ajanta','textile']
  },
  {
    id:'textile', title:'Traditional Indian Textile', hindi:'भारतीय वस्त्र परंपरा', period:'Historical–Modern', category:'Textile', region:'West', date:'Traditions spanning centuries', material:'Handwoven textile',
    origin:'Multiple regions of India',
    image:'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1500&q=86',
    description:'A representative view of the richness of Indian weaving, colour and dress traditions. Exact provenance should be established for individual objects.',
    significance:'Textiles carry regional identities, techniques and trade histories while changing with patronage and community practice.',
    credit:'Unsplash image / illustrative view', sourceName:'Ministry of Textiles, India', sourceUrl:'https://texmin.nic.in/',
    accent:'#B76F69', related:['miniature','nataraja','coins']
  }
];

export const museumTimeline = [
  { id:'indus', title:'Indus Valley Civilization', range:'c. 3300–1300 BCE', period:'Ancient', text:'Urban planning, trade, seals and craft traditions.' },
  { id:'vedic', title:'Vedic Period', range:'c. 1500–500 BCE', period:'Ancient', text:'Literature, ritual traditions and early social institutions.' },
  { id:'mauryan', title:'Mauryan Empire', range:'c. 322–185 BCE', period:'Ancient', text:'Imperial inscriptions, sculpture and administrative networks.' },
  { id:'gupta', title:'Gupta Era', range:'c. 320–550 CE', period:'Ancient', text:'Classical art, scholarship and temple-building traditions.' },
  { id:'medieval', title:'Medieval India', range:'c. 6th–13th centuries', period:'Medieval', text:'Regional kingdoms and enduring temple and manuscript cultures.' },
  { id:'sultanate', title:'Delhi Sultanate', range:'1206–1526', period:'Medieval', text:'Court, architecture and cross-cultural artistic exchange.' },
  { id:'mughal', title:'Mughal Period', range:'1526–1857', period:'Medieval', text:'Painting, gardens, architecture and manuscript ateliers.' },
  { id:'regional', title:'Regional Kingdoms', range:'Early medieval–19th century', period:'Medieval', text:'Distinct Maratha, Rajput, Sikh, Deccan and South Indian traditions.' },
  { id:'colonial', title:'Colonial Period', range:'1757–1947', period:'Modern', text:'Museums, archives, reform movements and resistance cultures.' },
  { id:'modern', title:'Modern India', range:'1947–present', period:'Modern', text:'The Republic, preservation, digitisation and contemporary heritage practice.' }
];
