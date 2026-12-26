import type { Lang } from './lib/site';

export interface GuideFaq {
  q: string;
  a: string;
}

export interface GuideRecord {
  slug: string;
  lang: Lang;
  pair: string;
  tab: string;
  title: string;
  description: string;
  kicker: string;
  lead: string;
  cta: string;
  causes: Array<{ title: string; body: string }>;
  steps: string[];
  faqs: GuideFaq[];
}

export const GUIDES: GuideRecord[] = [
  {
    slug: 'free-static-qr-code-never-expires',
    lang: 'en',
    pair: 'free-static-qr-code-never-expires-kr',
    tab: 'qr',
    title: 'Free Static QR Code Generator That Never Expires',
    description: 'Create a free static QR code in your browser. The payload lives in the image, so the code never expires and nothing is uploaded.',
    kicker: 'Static QR guide',
    lead: 'A static QR code stores the destination in the pixels. There is no tracking redirect, so the code keeps working without a subscription or an expiry clock.',
    cta: 'Open URL & Text QR',
    causes: [
      { title: 'Dynamic QR services expire', body: 'Many free generators wrap your URL in a short redirect. When the trial ends, the printed code still scans but lands on a dead page.' },
      { title: 'Uploading a menu or Wi-Fi poster is unnecessary', body: 'A static code can hold a URL or plain text directly. The image is the record, so a printer or slide deck does not need a vendor account.' },
      { title: 'Low contrast and tiny quiet zones fail scans', body: 'A code can be static and still fail if the quiet zone is missing or the colors are too close. Keep a clear margin and dark-on-light contrast.' }
    ],
    steps: [
      'Open URL & Text QR and paste the destination or message.',
      'Choose error correction, colors, quiet zone, and an optional center badge.',
      'Download a 1024px PNG or SVG. The file stays on your device.'
    ],
    faqs: [
      { q: 'Does a static QR code expire?', a: 'No. The payload is stored in the image itself. The code keeps working as long as the destination still exists.' },
      { q: 'Can I change the URL later?', a: 'A static code cannot be retargeted. Print a new image if the destination changes. That is the tradeoff for never depending on a redirect host.' },
      { q: 'Does QRLocal upload the text I type?', a: 'No. Generation runs in the browser. There is no server upload and no runtime API call.' }
    ]
  },
  {
    slug: 'free-static-qr-code-never-expires-kr',
    lang: 'ko',
    pair: 'free-static-qr-code-never-expires',
    tab: 'qr',
    title: '만료 없는 무료 정적 QR 코드 생성기',
    description: '브라우저에서 무료 정적 QR을 만듭니다. 내용이 이미지 안에 있어 만료되지 않고 서버로 전송되지 않습니다.',
    kicker: '정적 QR 가이드',
    lead: '정적 QR은 목적지를 픽셀 안에 저장합니다. 추적 리다이렉트가 없어 구독이나 만료 시계 없이 계속 동작합니다.',
    cta: 'URL·텍스트 QR 열기',
    causes: [
      { title: '동적 QR 서비스는 만료됩니다', body: '많은 무료 생성기는 URL을 짧은 리다이렉트로 감쌉니다. 체험이 끝나면 인쇄된 코드는 읽히지만 죽은 페이지로 연결됩니다.' },
      { title: '메뉴나 안내문을 업로드할 필요가 없습니다', body: '정적 코드는 URL이나 텍스트를 직접 담습니다. 이미지 자체가 기록이므로 인쇄물이나 슬라이드에 업체 계정이 필요 없습니다.' },
      { title: '낮은 대비와 좁은 여백은 스캔을 실패하게 합니다', body: '정적 코드라도 여백이 없거나 색이 비슷하면 읽히지 않습니다. 밝은 배경에 어두운 코드와 충분한 여백을 유지하세요.' }
    ],
    steps: [
      'URL·텍스트 QR을 열고 목적지 또는 문구를 붙여 넣습니다.',
      '오류 복원, 색, 여백, 선택 가운데 배지를 고릅니다.',
      '1024px PNG 또는 SVG를 저장합니다. 파일은 기기에만 남습니다.'
    ],
    faqs: [
      { q: '정적 QR 코드는 만료되나요?', a: '아니요. 내용이 이미지 자체에 저장됩니다. 목적지가 유지되는 한 코드도 계속 동작합니다.' },
      { q: '나중에 URL을 바꿀 수 있나요?', a: '정적 코드는 목적지를 바꿀 수 없습니다. 주소가 바뀌면 새 이미지를 인쇄하면 됩니다. 리다이렉트 서버에 의존하지 않는 대가입니다.' },
      { q: '입력한 텍스트가 업로드되나요?', a: '아니요. 생성은 브라우저에서 이뤄집니다. 서버 업로드도, 실행 중 API 호출도 없습니다.' }
    ]
  },
  {
    slug: 'wifi-qr-code-generator-offline',
    lang: 'en',
    pair: 'wifi-qr-code-generator-offline-kr',
    tab: 'structured',
    title: 'Offline Wi-Fi QR Code Generator',
    description: 'Make a Wi-Fi QR code offline. Encode SSID, WPA password, and hidden-network flags locally with no upload.',
    kicker: 'Wi-Fi QR guide',
    lead: 'A Wi-Fi QR uses the standard WIFI: string. Phones read the SSID, security type, and password from the image, so guests can join without typing.',
    cta: 'Open Wi-Fi QR',
    causes: [
      { title: 'The password never needs to leave the laptop', body: 'Online Wi-Fi QR sites receive the SSID and password. QRLocal builds the WIFI: payload in the browser only.' },
      { title: 'Reserved characters break naive strings', body: 'SSID or password values that contain ; : , or \\ must be escaped. The generator escapes those characters before drawing the code.' },
      { title: 'Hidden networks need the H flag', body: 'If the SSID is not broadcast, the QR must include H:true or many phones will not try to join.' }
    ],
    steps: [
      'Open the structured tab and choose Wi-Fi.',
      'Enter SSID, WPA/WEP/open security, password, and hidden-network if needed.',
      'Download the PNG or SVG and print it near the access point.'
    ],
    faqs: [
      { q: 'What string does a Wi-Fi QR contain?', a: 'A typical WPA code looks like WIFI:T:WPA;S:Network;P:password;; with reserved characters escaped.' },
      { q: 'Can I make an open guest network code?', a: 'Yes. Choose open security and leave the password empty. The payload uses T:nopass.' },
      { q: 'Is the Wi-Fi password uploaded?', a: 'No. The password is encoded locally into the QR image and is never sent to a server.' }
    ]
  },
  {
    slug: 'wifi-qr-code-generator-offline-kr',
    lang: 'ko',
    pair: 'wifi-qr-code-generator-offline',
    tab: 'structured',
    title: '오프라인 Wi-Fi QR 코드 생성기',
    description: 'SSID, WPA 비밀번호, 숨김 네트워크를 로컬에서 Wi-Fi QR로 만듭니다. 업로드가 없습니다.',
    kicker: 'Wi-Fi QR 가이드',
    lead: 'Wi-Fi QR은 표준 WIFI: 문자열을 씁니다. 휴대폰이 이미지에서 SSID, 보안 방식, 비밀번호를 읽어 입력 없이 접속합니다.',
    cta: 'Wi-Fi QR 열기',
    causes: [
      { title: '비밀번호가 노트북 밖으로 나갈 필요가 없습니다', body: '온라인 Wi-Fi QR 사이트는 SSID와 비밀번호를 받습니다. QRLocal은 WIFI: 내용을 브라우저에서만 만듭니다.' },
      { title: '예약 문자는 단순 문자열을 깨뜨립니다', body: 'SSID나 비밀번호에 ; : , \\ 가 있으면 이스케이프해야 합니다. 생성기가 코드를 그리기 전에 처리합니다.' },
      { title: '숨김 네트워크는 H 플래그가 필요합니다', body: 'SSID를 방송하지 않으면 QR에 H:true가 있어야 많은 휴대폰이 접속을 시도합니다.' }
    ],
    steps: [
      '구조화 탭을 열고 Wi-Fi를 고릅니다.',
      'SSID, WPA/WEP/개방 보안, 비밀번호, 필요하면 숨김 네트워크를 입력합니다.',
      'PNG 또는 SVG를 저장해 공유기 근처에 둡니다.'
    ],
    faqs: [
      { q: 'Wi-Fi QR에는 어떤 문자열이 들어가나요?', a: '일반적인 WPA 코드는 WIFI:T:WPA;S:Network;P:password;; 형태이며 예약 문자는 이스케이프됩니다.' },
      { q: '비밀번호 없는 게스트 망도 되나요?', a: '됩니다. 개방 보안을 고르고 비밀번호를 비우면 T:nopass가 들어갑니다.' },
      { q: 'Wi-Fi 비밀번호가 업로드되나요?', a: '아니요. 비밀번호는 QR 이미지 안에 로컬로만 인코딩되며 서버로 전송되지 않습니다.' }
    ]
  },
  {
    slug: 'vcard-business-card-qr-local',
    lang: 'en',
    pair: 'vcard-business-card-qr-local-kr',
    tab: 'structured',
    title: 'Local vCard Business Card QR Generator',
    description: 'Create a vCard QR for a business card in the browser. Name, phone, email, org, and URL stay on your device.',
    kicker: 'vCard QR guide',
    lead: 'A vCard QR stores a contact card as BEGIN:VCARD text. Scanning it lets a phone save the name, phone, email, organization, and URL without a hosted profile page.',
    cta: 'Open vCard QR',
    causes: [
      { title: 'Hosted digital cards can disappear', body: 'A profile URL depends on a vendor. A vCard payload lives in the printed code, so the contact still saves if the website is gone.' },
      { title: 'Punctuation in names must be escaped', body: 'Commas and semicolons are vCard separators. QRLocal escapes those characters so a name like Kim, Jin stays intact.' },
      { title: 'Only http and https URLs belong on a card', body: 'A contact URL should be a normal web address. Unsafe schemes are rejected before the QR is drawn.' }
    ],
    steps: [
      'Open the structured tab and choose vCard.',
      'Enter name, phone, email, organization, and URL.',
      'Download the PNG or SVG and place it on a card, badge, or slide.'
    ],
    faqs: [
      { q: 'What format does the contact QR use?', a: 'QRLocal writes a vCard 3.0 record with FN, N, TEL, EMAIL, ORG, and URL fields when those values are present.' },
      { q: 'Will phones offer to save the contact?', a: 'Most camera apps recognize BEGIN:VCARD and offer to add the person to contacts.' },
      { q: 'Is the contact uploaded?', a: 'No. The vCard text is encoded locally and never sent to a server.' }
    ]
  },
  {
    slug: 'vcard-business-card-qr-local-kr',
    lang: 'ko',
    pair: 'vcard-business-card-qr-local',
    tab: 'structured',
    title: '로컬 명함 vCard QR 생성기',
    description: '이름, 전화, 이메일, 조직, URL을 브라우저에서 명함 QR로 만듭니다. 연락처는 기기에만 남습니다.',
    kicker: '명함 QR 가이드',
    lead: 'vCard QR은 BEGIN:VCARD 텍스트로 연락처를 저장합니다. 스캔하면 호스팅 프로필 없이 이름, 전화, 메일, 조직, URL을 저장할 수 있습니다.',
    cta: '명함 QR 열기',
    causes: [
      { title: '호스팅 디지털 명함은 사라질 수 있습니다', body: '프로필 URL은 업체에 의존합니다. vCard 내용은 인쇄된 코드 안에 있어 웹사이트가 없어져도 연락처를 저장할 수 있습니다.' },
      { title: '이름의 구두점은 이스케이프해야 합니다', body: '쉼표와 세미콜론은 vCard 구분자입니다. QRLocal이 이스케이프하므로 Kim, Jin 같은 이름도 유지됩니다.' },
      { title: '명함 URL은 http와 https만 허용합니다', body: '연락처 URL은 일반 웹 주소여야 합니다. 안전하지 않은 스킴은 코드를 그리기 전에 거부됩니다.' }
    ],
    steps: [
      '구조화 탭을 열고 명함을 고릅니다.',
      '이름, 전화, 이메일, 조직, URL을 입력합니다.',
      'PNG 또는 SVG를 저장해 명함, 배지, 슬라이드에 넣습니다.'
    ],
    faqs: [
      { q: '연락처 QR은 어떤 형식인가요?', a: '값이 있으면 FN, N, TEL, EMAIL, ORG, URL 필드를 가진 vCard 3.0 기록을 씁니다.' },
      { q: '휴대폰이 연락처 저장을 제안하나요?', a: '대부분의 카메라 앱은 BEGIN:VCARD를 인식하고 연락처 추가를 제안합니다.' },
      { q: '연락처가 업로드되나요?', a: '아니요. vCard 텍스트는 로컬에서만 인코딩되며 서버로 전송되지 않습니다.' }
    ]
  },
  {
    slug: 'bulk-csv-qr-code-generator-zip',
    lang: 'en',
    pair: 'bulk-csv-qr-code-generator-zip-kr',
    tab: 'bulk',
    title: 'Bulk CSV to QR Code ZIP Generator',
    description: 'Turn a label,content CSV into a ZIP of static QR PNGs in the browser. Up to 200 rows, no upload.',
    kicker: 'Bulk QR guide',
    lead: 'Event badges, asset tags, and classroom links often start as a spreadsheet. QRLocal reads label,content rows, previews the grid, and packs PNG files plus a manifest into one local ZIP.',
    cta: 'Open Bulk CSV → ZIP',
    causes: [
      { title: 'One-by-one generators do not scale', body: 'Making 80 codes by hand invites mismatched labels. A CSV keeps the label and payload on the same row.' },
      { title: 'Cloud bulk tools receive the whole list', body: 'A guest list or asset register should not be uploaded just to draw QR images. ZIP packing can happen in the browser with JSZip.' },
      { title: 'Quoted commas are easy to split wrong', body: 'A label such as Desk, front must stay one field. The parser follows CSV quoting rules, including escaped quotes.' }
    ],
    steps: [
      'Paste or upload CSV with label,content rows. A header row is optional.',
      'Check the preview grid. QRLocal keeps the first 200 valid rows.',
      'Download the ZIP with PNG files and manifest.csv.'
    ],
    faqs: [
      { q: 'What CSV columns are required?', a: 'Use label,content. If a row has only one column, that value is treated as the QR content and a label is generated.' },
      { q: 'How many rows can I convert?', a: 'The studio accepts up to 200 rows in one local batch.' },
      { q: 'Does the CSV leave my computer?', a: 'No. Parsing, QR drawing, and ZIP creation all run locally.' }
    ]
  },
  {
    slug: 'bulk-csv-qr-code-generator-zip-kr',
    lang: 'ko',
    pair: 'bulk-csv-qr-code-generator-zip',
    tab: 'bulk',
    title: 'CSV 대량 QR ZIP 생성기',
    description: 'label,content CSV를 브라우저에서 정적 QR PNG ZIP으로 바꿉니다. 최대 200행, 업로드 없음.',
    kicker: '대량 QR 가이드',
    lead: '행사 배지, 자산 태그, 수업 링크는 보통 스프레드시트에서 시작합니다. QRLocal은 label,content 행을 읽고 격자를 미리 본 뒤 PNG와 매니페스트를 로컬 ZIP으로 묶습니다.',
    cta: 'CSV 대량 ZIP 열기',
    causes: [
      { title: '하나씩 만드는 생성기는 규모가 커지면 어렵습니다', body: '코드 80개를 손으로 만들면 라벨이 어긋나기 쉽습니다. CSV는 라벨과 내용을 같은 행에 둡니다.' },
      { title: '클라우드 대량 도구는 목록 전체를 받습니다', body: '게스트 명단이나 자산 대장을 QR 이미지 때문에 올릴 필요는 없습니다. ZIP 묶음은 브라우저에서 처리할 수 있습니다.' },
      { title: '따옴표 안 쉼표는 잘못 나누기 쉽습니다', body: 'Desk, front 같은 라벨은 한 칸으로 남아야 합니다. 파서는 이스케이프된 따옴표를 포함한 CSV 규칙을 따릅니다.' }
    ],
    steps: [
      'label,content 행의 CSV를 붙여 넣거나 올립니다. 헤더는 없어도 됩니다.',
      '미리보기 격자를 확인합니다. 유효한 앞 200행만 사용합니다.',
      'PNG 파일과 manifest.csv가 들어 있는 ZIP을 저장합니다.'
    ],
    faqs: [
      { q: '어떤 CSV 열이 필요한가요?', a: 'label,content를 쓰세요. 열이 하나뿐이면 그 값을 QR 내용으로 쓰고 라벨은 자동으로 만듭니다.' },
      { q: '한 번에 몇 행까지 되나요?', a: '한 번의 로컬 작업에서 최대 200행까지 변환합니다.' },
      { q: 'CSV가 컴퓨터를 떠나나요?', a: '아니요. 파싱, QR 그리기, ZIP 생성이 모두 로컬에서 실행됩니다.' }
    ]
  },
  {
    slug: 'ean13-code128-barcode-generator-local',
    lang: 'en',
    pair: 'ean13-code128-barcode-generator-local-kr',
    tab: 'barcode',
    title: 'Local EAN-13 and CODE128 Barcode Generator',
    description: 'Generate CODE128, EAN-13, UPC-A, CODE39, and ITF-14 barcodes locally with live checksum validation.',
    kicker: 'Barcode guide',
    lead: 'Retail and warehouse labels need the right symbology and a correct check digit. QRLocal validates EAN-13, UPC-A, and ITF-14 checksums before drawing CODE128, CODE39, or GS1 bars.',
    cta: 'Open Barcode Generator',
    causes: [
      { title: 'A wrong check digit will not scan at the till', body: 'EAN-13, UPC-A, and ITF-14 end with a GS1 check digit. The generator can append it from the body digits or reject a mismatch.' },
      { title: 'CODE128 and CODE39 accept different characters', body: 'CODE128 covers printable ASCII. CODE39 is limited to digits, uppercase letters, and a small symbol set. Live validation catches the difference.' },
      { title: 'Bar width and human-readable text affect print quality', body: 'Thin bars disappear on cheap printers. Adjust width and height, and keep the human-readable line if staff must type a fallback.' }
    ],
    steps: [
      'Open the Barcode tab and choose CODE128, EAN-13, UPC-A, CODE39, or ITF-14.',
      'Enter the value and watch the live checksum result.',
      'Set bar width, height, and text visibility, then download PNG or SVG.'
    ],
    faqs: [
      { q: 'Can I enter EAN-13 without the last digit?', a: 'Yes. Enter 12 digits and QRLocal appends the check digit. If you enter 13 digits, the checksum is verified.' },
      { q: 'Which format should a warehouse label use?', a: 'ITF-14 is common on cartons. CODE128 is common for internal SKUs and mixed text.' },
      { q: 'Is barcode generation uploaded?', a: 'No. Validation and drawing run in the browser, and the PNG or SVG stays on your device.' }
    ]
  },
  {
    slug: 'ean13-code128-barcode-generator-local-kr',
    lang: 'ko',
    pair: 'ean13-code128-barcode-generator-local',
    tab: 'barcode',
    title: '로컬 EAN-13·CODE128 바코드 생성기',
    description: 'CODE128, EAN-13, UPC-A, CODE39, ITF-14 바코드를 로컬에서 만들고 체크섬을 바로 검사합니다.',
    kicker: '바코드 가이드',
    lead: '매장과 창고 라벨은 올바른 심볼과 체크 숫자가 필요합니다. QRLocal은 EAN-13, UPC-A, ITF-14 체크섬을 검사한 뒤 CODE128, CODE39, GS1 막대를 그립니다.',
    cta: '바코드 생성기 열기',
    causes: [
      { title: '체크 숫자가 틀리면 계산대에서 읽히지 않습니다', body: 'EAN-13, UPC-A, ITF-14는 GS1 체크 숫자로 끝납니다. 생성기는 본문에서 숫자를 붙이거나 불일치를 거부합니다.' },
      { title: 'CODE128과 CODE39는 허용 문자가 다릅니다', body: 'CODE128은 인쇄 가능한 ASCII를 담습니다. CODE39는 숫자, 대문자, 일부 기호만 됩니다. 실시간 검사가 차이를 잡습니다.' },
      { title: '막대 너비와 숫자 표시는 인쇄 품질에 영향을 줍니다', body: '얇은 막대는 저가 프린터에서 사라집니다. 너비와 높이를 조절하고, 직원이 직접 입력해야 하면 숫자 줄을 남기세요.' }
    ],
    steps: [
      '바코드 탭을 열고 CODE128, EAN-13, UPC-A, CODE39, ITF-14 중 하나를 고릅니다.',
      '값을 입력하고 실시간 체크섬 결과를 확인합니다.',
      '막대 너비, 높이, 문자 표시를 정한 뒤 PNG 또는 SVG를 저장합니다.'
    ],
    faqs: [
      { q: 'EAN-13 마지막 자리 없이 입력해도 되나요?', a: '됩니다. 12자리를 넣으면 체크 숫자를 붙입니다. 13자리를 넣으면 체크섬을 검증합니다.' },
      { q: '창고 라벨에는 어떤 형식이 맞나요?', a: '박스에는 ITF-14가 흔하고, 내부 SKU와 혼합 문자에는 CODE128이 흔합니다.' },
      { q: '바코드 생성이 업로드되나요?', a: '아니요. 검사와 그리기는 브라우저에서 실행되고 PNG 또는 SVG는 기기에 남습니다.' }
    ]
  },
  {
    slug: 'decode-qr-code-image-offline',
    lang: 'en',
    pair: 'decode-qr-code-image-offline-kr',
    tab: 'scan',
    title: 'Decode a QR Code Image Offline',
    description: 'Drop or paste a QR or barcode image and decode the payload offline. No upload, no camera required.',
    kicker: 'Decoder guide',
    lead: 'Sometimes the code is already a screenshot, a downloaded badge, or a photo. QRLocal reads the image in the browser and shows the text, URL, Wi-Fi, or vCard payload without sending the file anywhere.',
    cta: 'Open Decoder',
    causes: [
      { title: 'Online decoders receive the image', body: 'A Wi-Fi poster or contact badge can contain secrets. Local decoding keeps the pixels on the device.' },
      { title: 'A photo may be large or inverted', body: 'The decoder scales the image and tries QR inversion, then common 1D barcode formats if no QR is found.' },
      { title: 'The payload type should be readable', body: 'A raw WIFI: or BEGIN:VCARD string is easy to misread. The decoder labels SSID, password, name, and URL fields when it can.' }
    ],
    steps: [
      'Open the Decode tab.',
      'Drop, paste, or choose a QR or barcode image.',
      'Copy the payload, or open the URL if it is http or https.'
    ],
    faqs: [
      { q: 'Do I need a camera?', a: 'No. This tool decodes an existing image file, screenshot, or pasted clipboard image.' },
      { q: 'Which codes can it read?', a: 'QR codes plus common barcodes such as CODE128, EAN-13, UPC-A, CODE39, and ITF.' },
      { q: 'Is the image uploaded?', a: 'No. Decoding uses local canvas pixels only. The file is not sent to a server.' }
    ]
  },
  {
    slug: 'decode-qr-code-image-offline-kr',
    lang: 'ko',
    pair: 'decode-qr-code-image-offline',
    tab: 'scan',
    title: 'QR 코드 이미지 오프라인 판독',
    description: 'QR·바코드 이미지를 놓거나 붙여 넣어 오프라인으로 내용을 읽습니다. 업로드와 카메라가 필요 없습니다.',
    kicker: '판독 가이드',
    lead: '코드가 이미 스크린샷, 받은 배지, 사진일 때가 있습니다. QRLocal은 브라우저에서 이미지를 읽고 텍스트, URL, Wi-Fi, 명함 내용을 보여 주며 파일을 어디로도 보내지 않습니다.',
    cta: '판독 도구 열기',
    causes: [
      { title: '온라인 판독기는 이미지를 받습니다', body: 'Wi-Fi 안내문이나 연락처 배지에는 비밀 값이 있을 수 있습니다. 로컬 판독은 픽셀을 기기에 둡니다.' },
      { title: '사진은 크거나 반전되어 있을 수 있습니다', body: '판독기는 이미지를 줄이고 QR 반전을 시도한 뒤, QR이 없으면 일반 1D 바코드 형식을 시도합니다.' },
      { title: '내용 유형은 읽기 쉬워야 합니다', body: 'WIFI: 나 BEGIN:VCARD 원문은 잘못 읽기 쉽습니다. 가능하면 SSID, 비밀번호, 이름, URL 필드를 구분해 보여 줍니다.' }
    ],
    steps: [
      '판독 탭을 엽니다.',
      'QR 또는 바코드 이미지를 놓거나 붙여 넣거나 선택합니다.',
      '내용을 복사하거나, http/https URL이면 엽니다.'
    ],
    faqs: [
      { q: '카메라가 필요한가요?', a: '아니요. 이 도구는 기존 이미지 파일, 스크린샷, 클립보드 이미지를 판독합니다.' },
      { q: '어떤 코드를 읽나요?', a: 'QR 코드와 CODE128, EAN-13, UPC-A, CODE39, ITF 같은 일반 바코드를 읽습니다.' },
      { q: '이미지가 업로드되나요?', a: '아니요. 판독은 로컬 캔버스 픽셀만 사용합니다. 파일은 서버로 전송되지 않습니다.' }
    ]
  }
];
