# AquaPure Mongolia — Phase 2 local demo

## Одоо ажиллаж байгаа Phase 1-ийг шинэчлэх (өгөгдлөө хадгална)
1. Хуучин серверийн терминал дээр Ctrl+C дарна. `server/data` болон `.env` файлыг нөөцөлнө.
2. ZIP задлаад шинэ `aquapure-mongolia/server` хавтасны `public` болон `src` хавтсыг хуучин `server` дотор хуулж нэгтгэнэ. `package.json`-ийг мөн хуулна. Хуучин `.env`, `data` хавтсыг устгахгүй.
3. Хуучин серверийн хавтсаас `npm install`, `npm run db:migrate`, `npm run dev` ажиллуулна.
4. http://localhost:4000 нээнэ. Frontend болон API нэг порт дээр ажиллана.

## Шинээр суулгах (Windows PowerShell)
ZIP задлаад `aquapure-mongolia/server` дотор терминал нээнэ.
```powershell
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
$secret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
$lines = @(Get-Content .env | Where-Object { $_ -notmatch '^\s*JWT_SECRET\s*=' })
$lines += "JWT_SECRET=$secret"
$lines | Set-Content .env -Encoding ascii
npm run db:migrate
npm run db:seed
npm run dev
```
http://localhost:4000 — веб; http://localhost:4000/api/health — API шалгах.

## Туршилтын хэрэглэгч
`admin@example.com` / `ChangeMe-12345` (анхны seed тохиргоо, хэрэв өөрчилсөн бол өөрийн тохиргоог хэрэглэнэ). Зөвхөн локал демо. Хэрэглэгчийг вебээс шинээр бүртгүүлж захиалга үүсгэнэ. Админаар нэвтэрч баталгаажуулах, хүргэлт, суурилуулсан огноо бүртгэх, шүүлтүүр сольсныг тэмдэглэх, бүтээгдэхүүн нэмэх, засах, архивлах боломжтой.

## Хязгаарлалт
Frontend нь HTML/CSS/JS, Express static-ээр нэг порт дээр үйлчилнэ (React/Vite шаардлагагүй). Сагс браузерт, захиалга/төхөөрөмж DB-д хадгалагдана. Үнэ, нөөцийг сервер баталгаажуулдаг. Бүтээгдэхүүн нэмэхэд шүүлтүүрийн төрөл/интервалыг засах тусгай UI хараахан байхгүй; seed бүтээгдэхүүнүүдийн хуваарь ажиллана. Зураг нь CSS загвар, бодит бүтээгдэхүүний зураг биш. COD захиалга л дэмждэг, QPay, SMS/email, автомат мэдэгдэл, техникчийн тусгай самбар, төлбөрийн бүртгэл, production deployment байхгүй. Каталогийн үзүүлэлт болон шүүлтүүрийн интервал демо; бодит үйлдвэрлэгчийн мэдээллээр солино. Default admin/technician нууц үгийг үйлдвэрлэлийн орчинд хэрэглэхгүй. Сервер localhost дээр хязгаарлагдсан. JavaScript синтакс ба SQL схемийг шалгасан; npm dependency суулгалт, браузерийн бүрэн интеграцийн туршилт хийгдээгүй.
