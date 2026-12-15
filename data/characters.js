/* data/characters.js — THẺ MẪU CÓ SẴN (Starry Hollywood Cards)
   36 thẻ mẫu: ca sĩ, rapper và diễn viên Mỹ, chia thành 3 bộ sưu tập.
   Quy ước trường dữ liệu:
     name    = tên nghệ sĩ            movie  = bộ sưu tập (hoàn thành đủ bộ được thưởng vé)
     role    = tác phẩm tiêu biểu     chinese = thể loại / lĩnh vực (tên trường giữ nguyên để tương thích mã nguồn)
     style   = Ca sĩ | Rapper | Diễn viên | Khác
   Thẻ mẫu KHÔNG dùng ảnh người thật; người chơi có thể tự tải ảnh của riêng mình ở mục Quản lý thẻ (lưu trên thiết bị).
   Thẻ do người chơi thêm/sửa nằm trong IndexedDB, không nằm ở đây.
*/

let characters = [
  {id:"taylor-swift",movie:"Pop Icons",role:"1989",name:"Taylor Swift",chinese:"Pop · Country",gender:"female",style:"Ca sĩ",rarity:"UR",symbol:"♪",initials:"TS",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"beyonce",movie:"Pop Icons",role:"Lemonade",name:"Beyoncé",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"LR",symbol:"♪",initials:"BE",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"michael-jackson",movie:"Pop Icons",role:"Thriller",name:"Michael Jackson",chinese:"Pop · R&B",gender:"male",style:"Ca sĩ",rarity:"MR",symbol:"♪",initials:"MJ",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"madonna",movie:"Pop Icons",role:"Like a Prayer",name:"Madonna",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"LR",symbol:"♪",initials:"MA",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"lady-gaga",movie:"Pop Icons",role:"The Fame",name:"Lady Gaga",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"SSR",symbol:"♪",initials:"LG",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"bruno-mars",movie:"Pop Icons",role:"24K Magic",name:"Bruno Mars",chinese:"Pop · Funk",gender:"male",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"BM",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"mariah-carey",movie:"Pop Icons",role:"Daydream",name:"Mariah Carey",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"SSR",symbol:"♪",initials:"MC",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"elvis-presley",movie:"Pop Icons",role:"Heartbreak Hotel",name:"Elvis Presley",chinese:"Rock and roll",gender:"male",style:"Ca sĩ",rarity:"MR",symbol:"♪",initials:"EP",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"katy-perry",movie:"Pop Icons",role:"Teenage Dream",name:"Katy Perry",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"KP",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"ariana-grande",movie:"Pop Icons",role:"Thank U, Next",name:"Ariana Grande",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"AG",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"billie-eilish",movie:"Pop Icons",role:"Happier Than Ever",name:"Billie Eilish",chinese:"Alt-pop",gender:"female",style:"Ca sĩ",rarity:"UR",symbol:"♪",initials:"BE",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"justin-timberlake",movie:"Pop Icons",role:"FutureSex/LoveSounds",name:"Justin Timberlake",chinese:"Pop · R&B",gender:"male",style:"Ca sĩ",rarity:"R",symbol:"♪",initials:"JT",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"eminem",movie:"Hip-Hop Royalty",role:"The Marshall Mathers LP",name:"Eminem",chinese:"Hip-hop · Detroit",gender:"male",style:"Rapper",rarity:"LR",symbol:"♛",initials:"EM",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"jay-z",movie:"Hip-Hop Royalty",role:"Reasonable Doubt",name:"Jay-Z",chinese:"Hip-hop · Brooklyn",gender:"male",style:"Rapper",rarity:"UR",symbol:"♛",initials:"JZ",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"snoop-dogg",movie:"Hip-Hop Royalty",role:"Doggystyle",name:"Snoop Dogg",chinese:"Hip-hop · Long Beach",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"SD",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"tupac-shakur",movie:"Hip-Hop Royalty",role:"All Eyez on Me",name:"Tupac Shakur",chinese:"Hip-hop · West Coast",gender:"male",style:"Rapper",rarity:"MR",symbol:"♛",initials:"TS",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"notorious-big",movie:"Hip-Hop Royalty",role:"Ready to Die",name:"The Notorious B.I.G.",chinese:"Hip-hop · Brooklyn",gender:"male",style:"Rapper",rarity:"LR",symbol:"♛",initials:"BIG",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"kendrick-lamar",movie:"Hip-Hop Royalty",role:"Good Kid, m.A.A.d City",name:"Kendrick Lamar",chinese:"Hip-hop · Compton",gender:"male",style:"Rapper",rarity:"UR",symbol:"♛",initials:"KL",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"dr-dre",movie:"Hip-Hop Royalty",role:"The Chronic",name:"Dr. Dre",chinese:"Hip-hop · Compton",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"DD",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"nas",movie:"Hip-Hop Royalty",role:"Illmatic",name:"Nas",chinese:"Hip-hop · Queens",gender:"male",style:"Rapper",rarity:"SR",symbol:"♛",initials:"NA",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"cardi-b",movie:"Hip-Hop Royalty",role:"Invasion of Privacy",name:"Cardi B",chinese:"Hip-hop · Bronx",gender:"female",style:"Rapper",rarity:"SR",symbol:"♛",initials:"CB",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"travis-scott",movie:"Hip-Hop Royalty",role:"Astroworld",name:"Travis Scott",chinese:"Hip-hop · Houston",gender:"male",style:"Rapper",rarity:"R",symbol:"♛",initials:"TS",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"lil-wayne",movie:"Hip-Hop Royalty",role:"Tha Carter III",name:"Lil Wayne",chinese:"Hip-hop · New Orleans",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"LW",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"ice-cube",movie:"Hip-Hop Royalty",role:"AmeriKKKa's Most Wanted",name:"Ice Cube",chinese:"Hip-hop · Los Angeles",gender:"male",style:"Rapper",rarity:"R",symbol:"♛",initials:"IC",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"leonardo-dicaprio",movie:"Hollywood A-List",role:"Titanic",name:"Leonardo DiCaprio",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"UR",symbol:"★",initials:"LD",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"tom-hanks",movie:"Hollywood A-List",role:"Forrest Gump",name:"Tom Hanks",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"LR",symbol:"★",initials:"TH",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"meryl-streep",movie:"Hollywood A-List",role:"The Devil Wears Prada",name:"Meryl Streep",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"LR",symbol:"★",initials:"MS",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"denzel-washington",movie:"Hollywood A-List",role:"Training Day",name:"Denzel Washington",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"DW",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"robert-de-niro",movie:"Hollywood A-List",role:"Taxi Driver",name:"Robert De Niro",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"UR",symbol:"★",initials:"RN",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"brad-pitt",movie:"Hollywood A-List",role:"Fight Club",name:"Brad Pitt",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"BP",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"jennifer-lawrence",movie:"Hollywood A-List",role:"The Hunger Games",name:"Jennifer Lawrence",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"SR",symbol:"★",initials:"JL",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"will-smith",movie:"Hollywood A-List",role:"Men in Black",name:"Will Smith",chinese:"Diễn viên · Rapper",gender:"male",style:"Diễn viên",rarity:"SR",symbol:"★",initials:"WS",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"scarlett-johansson",movie:"Hollywood A-List",role:"Lost in Translation",name:"Scarlett Johansson",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"R",symbol:"★",initials:"SJ",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"morgan-freeman",movie:"Hollywood A-List",role:"The Shawshank Redemption",name:"Morgan Freeman",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"MF",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"marilyn-monroe",movie:"Hollywood A-List",role:"Some Like It Hot",name:"Marilyn Monroe",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"MR",symbol:"★",initials:"MM",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"julia-roberts",movie:"Hollywood A-List",role:"Pretty Woman",name:"Julia Roberts",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"R",symbol:"★",initials:"JR",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
];
const baseCharacters = characters.map(c => ({...c}));
