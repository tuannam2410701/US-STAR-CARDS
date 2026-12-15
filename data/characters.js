/* data/characters.js — THẺ MẪU CÓ SẴN (Starry Hollywood Cards)
   36 thẻ mẫu: ca sĩ, rapper và diễn viên Mỹ, chia thành 3 bộ sưu tập.
   Quy ước trường dữ liệu:
     name    = tên nghệ sĩ            movie  = năm sinh
     role    = sản phẩm               chinese = thể loại (tên trường giữ nguyên để tương thích mã nguồn)
     style   = lĩnh vực tự nhập        rarity = R (Bình thường) | SSR (Đặc biệt)
   Thẻ mẫu KHÔNG dùng ảnh người thật; người chơi có thể tự tải ảnh của riêng mình ở mục Quản lý thẻ (lưu trên thiết bị).
   Thẻ do người chơi thêm/sửa nằm trong IndexedDB, không nằm ở đây.
*/

let characters = [
  {id:"taylor-swift",movie:"1989",role:"1989",name:"Taylor Swift",chinese:"Pop · Country",gender:"female",style:"Ca sĩ",rarity:"UR",symbol:"♪",initials:"TS",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"beyonce",movie:"1981",role:"Lemonade",name:"Beyoncé",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"LR",symbol:"♪",initials:"BE",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"michael-jackson",movie:"1958",role:"Thriller",name:"Michael Jackson",chinese:"Pop · R&B",gender:"male",style:"Ca sĩ",rarity:"MR",symbol:"♪",initials:"MJ",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"madonna",movie:"1958",role:"Like a Prayer",name:"Madonna",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"LR",symbol:"♪",initials:"MA",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"lady-gaga",movie:"1986",role:"The Fame",name:"Lady Gaga",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"SSR",symbol:"♪",initials:"LG",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"bruno-mars",movie:"1985",role:"24K Magic",name:"Bruno Mars",chinese:"Pop · Funk",gender:"male",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"BM",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"mariah-carey",movie:"1969",role:"Daydream",name:"Mariah Carey",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"SSR",symbol:"♪",initials:"MC",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"elvis-presley",movie:"1935",role:"Heartbreak Hotel",name:"Elvis Presley",chinese:"Rock and roll",gender:"male",style:"Ca sĩ",rarity:"MR",symbol:"♪",initials:"EP",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"katy-perry",movie:"1984",role:"Teenage Dream",name:"Katy Perry",chinese:"Pop",gender:"female",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"KP",art1:"#512262",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"ariana-grande",movie:"1993",role:"Thank U, Next",name:"Ariana Grande",chinese:"Pop · R&B",gender:"female",style:"Ca sĩ",rarity:"SR",symbol:"♪",initials:"AG",art1:"#572868",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"billie-eilish",movie:"2001",role:"Happier Than Ever",name:"Billie Eilish",chinese:"Alt-pop",gender:"female",style:"Ca sĩ",rarity:"UR",symbol:"♪",initials:"BE",art1:"#5d2e6e",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"justin-timberlake",movie:"1981",role:"FutureSex/LoveSounds",name:"Justin Timberlake",chinese:"Pop · R&B",gender:"male",style:"Ca sĩ",rarity:"R",symbol:"♪",initials:"JT",art1:"#633474",art2:"#1a1030",accent:"#e9a6ff"},
  {id:"eminem",movie:"1972",role:"The Marshall Mathers LP",name:"Eminem",chinese:"Hip-hop · Detroit",gender:"male",style:"Rapper",rarity:"LR",symbol:"♛",initials:"EM",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"jay-z",movie:"1969",role:"Reasonable Doubt",name:"Jay-Z",chinese:"Hip-hop · Brooklyn",gender:"male",style:"Rapper",rarity:"UR",symbol:"♛",initials:"JZ",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"snoop-dogg",movie:"1971",role:"Doggystyle",name:"Snoop Dogg",chinese:"Hip-hop · Long Beach",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"SD",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"tupac-shakur",movie:"1971",role:"All Eyez on Me",name:"Tupac Shakur",chinese:"Hip-hop · West Coast",gender:"male",style:"Rapper",rarity:"MR",symbol:"♛",initials:"TS",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"notorious-big",movie:"1972",role:"Ready to Die",name:"The Notorious B.I.G.",chinese:"Hip-hop · Brooklyn",gender:"male",style:"Rapper",rarity:"LR",symbol:"♛",initials:"BIG",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"kendrick-lamar",movie:"1987",role:"Good Kid, m.A.A.d City",name:"Kendrick Lamar",chinese:"Hip-hop · Compton",gender:"male",style:"Rapper",rarity:"UR",symbol:"♛",initials:"KL",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"dr-dre",movie:"1965",role:"The Chronic",name:"Dr. Dre",chinese:"Hip-hop · Compton",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"DD",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"nas",movie:"1973",role:"Illmatic",name:"Nas",chinese:"Hip-hop · Queens",gender:"male",style:"Rapper",rarity:"SR",symbol:"♛",initials:"NA",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"cardi-b",movie:"1992",role:"Invasion of Privacy",name:"Cardi B",chinese:"Hip-hop · Bronx",gender:"female",style:"Rapper",rarity:"SR",symbol:"♛",initials:"CB",art1:"#523a17",art2:"#1a1410",accent:"#f2c46d"},
  {id:"travis-scott",movie:"1991",role:"Astroworld",name:"Travis Scott",chinese:"Hip-hop · Houston",gender:"male",style:"Rapper",rarity:"R",symbol:"♛",initials:"TS",art1:"#58401d",art2:"#1a1410",accent:"#f2c46d"},
  {id:"lil-wayne",movie:"1982",role:"Tha Carter III",name:"Lil Wayne",chinese:"Hip-hop · New Orleans",gender:"male",style:"Rapper",rarity:"SSR",symbol:"♛",initials:"LW",art1:"#5e4623",art2:"#1a1410",accent:"#f2c46d"},
  {id:"ice-cube",movie:"1969",role:"AmeriKKKa's Most Wanted",name:"Ice Cube",chinese:"Hip-hop · Los Angeles",gender:"male",style:"Rapper",rarity:"R",symbol:"♛",initials:"IC",art1:"#644c29",art2:"#1a1410",accent:"#f2c46d"},
  {id:"leonardo-dicaprio",movie:"1974",role:"Titanic",name:"Leonardo DiCaprio",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"UR",symbol:"★",initials:"LD",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"tom-hanks",movie:"1956",role:"Forrest Gump",name:"Tom Hanks",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"LR",symbol:"★",initials:"TH",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"meryl-streep",movie:"1949",role:"The Devil Wears Prada",name:"Meryl Streep",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"LR",symbol:"★",initials:"MS",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"denzel-washington",movie:"1954",role:"Training Day",name:"Denzel Washington",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"DW",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"robert-de-niro",movie:"1943",role:"Taxi Driver",name:"Robert De Niro",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"UR",symbol:"★",initials:"RN",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"brad-pitt",movie:"1963",role:"Fight Club",name:"Brad Pitt",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"BP",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"jennifer-lawrence",movie:"1990",role:"The Hunger Games",name:"Jennifer Lawrence",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"SR",symbol:"★",initials:"JL",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"will-smith",movie:"1968",role:"Men in Black",name:"Will Smith",chinese:"Diễn viên · Rapper",gender:"male",style:"Diễn viên",rarity:"SR",symbol:"★",initials:"WS",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"scarlett-johansson",movie:"1984",role:"Lost in Translation",name:"Scarlett Johansson",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"R",symbol:"★",initials:"SJ",art1:"#621927",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"morgan-freeman",movie:"1937",role:"The Shawshank Redemption",name:"Morgan Freeman",chinese:"Diễn viên · Hollywood",gender:"male",style:"Diễn viên",rarity:"SSR",symbol:"★",initials:"MF",art1:"#681f2d",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"marilyn-monroe",movie:"1926",role:"Some Like It Hot",name:"Marilyn Monroe",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"MR",symbol:"★",initials:"MM",art1:"#6e2533",art2:"#1b0f14",accent:"#ff9aa8"},
  {id:"julia-roberts",movie:"1967",role:"Pretty Woman",name:"Julia Roberts",chinese:"Diễn viên · Hollywood",gender:"female",style:"Diễn viên",rarity:"R",symbol:"★",initials:"JR",art1:"#742b39",art2:"#1b0f14",accent:"#ff9aa8"},
];
const baseCharacters = characters.map(c => ({...c}));
