/* 商品视觉：全部使用本地 SVG，不依赖外部图片。 */
window.QH = window.QH || {};

(function () {
  const categoryNames = QH.data.categoryNames;

  const shadow = '<ellipse cx="300" cy="385" rx="148" ry="17" fill="rgba(39,45,34,.12)"/>';

  const objects = {
    camera: `
      <g transform="rotate(-4 300 220)">
        <rect x="190" y="76" width="220" height="280" rx="30" fill="#F8EDDF" stroke="#3E332B" stroke-width="3"/>
        <rect x="232" y="52" width="136" height="42" rx="18" fill="#3E332B"/>
        <rect x="246" y="64" width="54" height="12" rx="6" fill="#D98E75"/>
        <rect x="220" y="116" width="160" height="48" rx="10" fill="#E8A893"/>
        <rect x="220" y="116" width="160" height="11" rx="5" fill="#E7C77C"/>
        <rect x="220" y="128" width="160" height="10" fill="#C3634D"/>
        <rect x="220" y="139" width="160" height="9" fill="#7C9A88"/>
        <rect x="220" y="149" width="160" height="15" rx="6" fill="#F2E3D4"/>
        <circle cx="300" cy="248" r="68" fill="#2C2A26"/>
        <circle cx="300" cy="248" r="50" fill="#60726C"/>
        <circle cx="300" cy="248" r="31" fill="#182723"/>
        <circle cx="284" cy="232" r="8" fill="#EBF2E9" opacity=".55"/>
        <circle cx="370" cy="100" r="9" fill="#EDD292"/>
        <rect x="226" y="332" width="148" height="7" rx="3.5" fill="#D6C4B0"/>
        <path d="M385 98c9 0 15 7 15 15" fill="none" stroke="#F8EDDF" stroke-width="3" opacity=".55"/>
      </g>
      <g fill="none" stroke="#E5BEAA" stroke-width="2">
        <path d="M144 152c18-28 40-42 72-46"/>
        <path d="M445 260c22 14 34 34 37 60"/>
      </g>
    `,

    books: `
      <g transform="translate(158 132) rotate(-3 145 130)">
        <rect x="4" y="168" width="286" height="40" rx="6" fill="#30533F"/>
        <rect x="22" y="120" width="268" height="42" rx="6" fill="#D2AD66"/>
        <rect x="0" y="72" width="286" height="42" rx="6" fill="#A64E3D"/>
        <rect x="28" y="26" width="258" height="42" rx="6" fill="#E8D8B7"/>
        <rect x="18" y="128" width="250" height="4" fill="#F8EEDA" opacity=".65"/>
        <rect x="0" y="82" width="252" height="4" fill="#F8EEDA" opacity=".3"/>
        <rect x="28" y="38" width="238" height="4" fill="#8E7758" opacity=".4"/>
        <path d="M244 28v34l-11-8-11 8V28" fill="#E2764D"/>
        <path d="M39 180h135" stroke="#D7C6A9" stroke-width="2" opacity=".45"/>
        <path d="M38 46h120" stroke="#9A866B" stroke-width="2.5" opacity=".55"/>
      </g>
      <circle cx="456" cy="120" r="22" fill="#E2764D" opacity=".22"/>
    `,

    bike: `
      <g fill="none" stroke="#2E4135" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="151" cy="312" r="80" stroke-width="6"/>
        <circle cx="451" cy="312" r="80" stroke-width="6"/>
        <path d="M151 312h149l-40-119H151"/>
        <path d="M300 312l34-119h64"/>
        <path d="M260 193h93"/>
        <path d="M398 193l53 119"/>
        <path d="M300 312l61-119"/>
        <path d="M342 205l-20-24"/>
      </g>
      <g stroke="#829486" stroke-width="1.6" opacity=".55">
        <path d="M151 238v74M114 265l74 52M114 359l74-52M188 265l-74 52"/>
        <path d="M451 238v74M414 265l74 52M414 359l74-52M488 265l-74 52"/>
      </g>
      <path d="M247 179h54c8 0 12 9 7 15l-21 21h-43l3-36Z" fill="#E1B777" stroke="#2E4135" stroke-width="4"/>
      <path d="M314 205c-8-17-26-22-42-22" fill="none" stroke="#2E4135" stroke-width="8" stroke-linecap="round"/>
      <path d="M360 185h53" stroke="#2E4135" stroke-width="8" stroke-linecap="round"/>
      <circle cx="300" cy="312" r="13" fill="#E2764D" stroke="#2E4135" stroke-width="4"/>
      <path d="M306 292l26-10M294 330l-28 10" stroke="#2E4135" stroke-width="6" stroke-linecap="round"/>
      <circle cx="451" cy="312" r="9" fill="#E7DCC5" stroke="#2E4135" stroke-width="3"/>
    `,

    lamp: `
      <g>
        <ellipse cx="302" cy="358" rx="96" ry="20" fill="#F0E4D1" stroke="#6A5A46" stroke-width="3"/>
        <path d="M300 348c0-104 3-157 78-184" fill="none" stroke="#596B58" stroke-width="10" stroke-linecap="round"/>
        <path d="M338 148l109-14 18 53-130 18-9-36c-2-10 3-18 12-21Z" fill="#F3D8A4" stroke="#4B4538" stroke-width="3"/>
        <path d="M352 199h118l-31 78H333l19-78Z" fill="#F5DCA9" opacity=".55"/>
        <circle cx="381" cy="162" r="6" fill="#E2764D"/>
        <path d="M392 352h85" stroke="#D6C5AD" stroke-width="4" stroke-linecap="round"/>
        <path d="M420 350l-18 10 22 8 22-12-26-6Z" fill="#E7D3B6" opacity=".7"/>
        <circle cx="255" cy="130" r="5" fill="#9EAD93" opacity=".7"/>
        <circle cx="477" cy="276" r="8" fill="#E7C77C" opacity=".5"/>
      </g>
    `,

    speaker: `
      <g>
        <rect x="184" y="100" width="232" height="276" rx="38" fill="#292A27" stroke="#1B1C1A" stroke-width="3"/>
        <rect x="202" y="118" width="196" height="240" rx="27" fill="#363733"/>
        <rect x="202" y="118" width="196" height="240" rx="27" fill="url(#speakerMesh)"/>
        <rect x="420" y="152" width="24" height="124" rx="12" fill="#B79B68" transform="rotate(7 432 214)"/>
        <text x="300" y="166" text-anchor="middle" fill="#D9C59F" font-family="Georgia, serif" font-size="17" letter-spacing="5">MARSHALL</text>
        <circle cx="300" cy="327" r="22" fill="#C6AD79"/>
        <circle cx="300" cy="327" r="9" fill="#393A35"/>
        <path d="M206 188h188" stroke="#5E5F58" stroke-width="1.5" opacity=".5"/>
      </g>
      <defs>
        <pattern id="speakerMesh" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="1.7" fill="#4D4E48"/>
        </pattern>
      </defs>
      <circle cx="456" cy="92" r="10" fill="#E6CF9F" opacity=".7"/>
    `,

    ukulele: `
      <g transform="rotate(-17 300 225)">
        <ellipse cx="297" cy="306" rx="86" ry="70" fill="#C8774B" stroke="#4D3327" stroke-width="3"/>
        <ellipse cx="297" cy="239" rx="65" ry="58" fill="#D98A59" stroke="#4D3327" stroke-width="3"/>
        <circle cx="297" cy="264" r="25" fill="#3D2C24"/>
        <circle cx="290" cy="257" r="7" fill="#D9AD7E" opacity=".4"/>
        <rect x="289" y="68" width="16" height="157" rx="7" fill="#5B3A29" stroke="#3D2C24" stroke-width="2"/>
        <rect x="274" y="37" width="46" height="48" rx="8" fill="#5B3A29"/>
        <circle cx="284" cy="51" r="4" fill="#D5BE96"/>
        <circle cx="310" cy="51" r="4" fill="#D5BE96"/>
        <path d="M282 68v217M291 68v217M300 68v217M309 68v217M318 68v217" stroke="#E5CFA6" stroke-width="1.4" opacity=".75"/>
        <rect x="263" y="336" width="68" height="7" rx="3.5" fill="#4B3327"/>
        <path d="M211 303c-8-16-8-31 0-44M383 303c8-16 8-31 0-44" fill="none" stroke="#F1DEB8" stroke-width="2" opacity=".45"/>
      </g>
      <circle cx="159" cy="126" r="7" fill="#E2764D" opacity=".55"/>
    `,

    jacket: `
      <g>
        <path d="M262 79l38-18 38 18 41 24 34 97-38 17-17-45 2 153c-42 15-82 15-124 0l2-153-17 45-38-17 34-97 41-24Z" fill="#677A5E" stroke="#334234" stroke-width="3"/>
        <path d="M262 79c10 22 24 32 38 32s28-10 38-32" fill="#7C8D70" stroke="#334234" stroke-width="3"/>
        <path d="M300 111v214" stroke="#303F31" stroke-width="4"/>
        <path d="M300 111c9 14 9 25 0 38" fill="none" stroke="#D1C5A7" stroke-width="2"/>
        <path d="M246 196l-19 14 22 14M354 196l19 14-22 14" fill="none" stroke="#3A493A" stroke-width="3"/>
        <path d="M246 246h38v28h-38zM316 246h38v28h-38z" fill="none" stroke="#465743" stroke-width="3" opacity=".75"/>
        <circle cx="300" cy="157" r="4" fill="#D9C8A6"/>
        <path d="M211 142l-18 43M389 142l18 43" stroke="#43533E" stroke-width="2" opacity=".5"/>
      </g>
      <path d="M431 300c18-8 31 2 27 17-4 14-22 17-31 6" fill="none" stroke="#D9C9A7" stroke-width="2" opacity=".45"/>
    `,

    racket: `
      <g transform="rotate(-17 260 225)">
        <ellipse cx="259" cy="151" rx="74" ry="103" fill="#F1E5CF" stroke="#385267" stroke-width="4"/>
        <g stroke="#91A7AE" stroke-width="1.4" opacity=".8">
          <path d="M208 99h102M204 122h110M201 146h116M201 170h116M206 194h106M214 216h90"/>
          <path d="M219 74v174M242 62v194M266 58v202M290 64v190M312 82v156"/>
        </g>
        <path d="M259 254v70" stroke="#385267" stroke-width="10" stroke-linecap="round"/>
        <rect x="247" y="317" width="24" height="63" rx="10" fill="#7B644B"/>
        <path d="M249 326h20M249 336h20M249 346h20M249 356h20" stroke="#3F342A" stroke-width="2"/>
      </g>
      <g transform="rotate(21 383 236)">
        <ellipse cx="383" cy="169" rx="62" ry="86" fill="#F2E8D5" stroke="#385267" stroke-width="4"/>
        <g stroke="#9DB1B6" stroke-width="1.3" opacity=".82">
          <path d="M338 120h90M333 140h100M330 160h106M330 180h106M334 200h100M344 217h80"/>
          <path d="M348 94v140M368 84v160M390 82v168M411 90v150M430 110v108"/>
        </g>
        <path d="M383 255v55" stroke="#385267" stroke-width="9" stroke-linecap="round"/>
        <rect x="373" y="307" width="20" height="54" rx="9" fill="#8A6A4C"/>
      </g>
      <g>
        <ellipse cx="451" cy="358" rx="25" ry="12" fill="#F7EFE0" stroke="#6C766D" stroke-width="2" transform="rotate(-25 451 358)"/>
        <path d="M432 349l-19-28 44 3-15 39-10-14Z" fill="#F8F1E3" stroke="#6C766D" stroke-width="2"/>
        <path d="M409 321l15-9M405 333l19-4M412 343l13 2" stroke="#A9AEA0" stroke-width="1.5"/>
      </g>
    `,

    tablet: `
      <g transform="rotate(-3 300 220)">
        <rect x="188" y="68" width="230" height="306" rx="22" fill="#252927" stroke="#141816" stroke-width="4"/>
        <rect x="201" y="81" width="204" height="280" rx="13" fill="#D8E2E5"/>
        <rect x="201" y="81" width="204" height="280" rx="13" fill="url(#tabletScreen)"/>
        <rect x="222" y="108" width="70" height="8" rx="4" fill="#385140" opacity=".7"/>
        <rect x="222" y="130" width="158" height="64" rx="7" fill="#F8F3E8" opacity=".78"/>
        <rect x="235" y="145" width="58" height="6" rx="3" fill="#82927D" opacity=".6"/>
        <rect x="235" y="160" width="98" height="5" rx="2.5" fill="#A0AB9A" opacity=".55"/>
        <rect x="222" y="210" width="72" height="74" rx="7" fill="#E7D3AF" opacity=".8"/>
        <rect x="306" y="210" width="74" height="74" rx="7" fill="#C6D3BB" opacity=".75"/>
        <rect x="222" y="299" width="158" height="9" rx="4.5" fill="#8C9B8C" opacity=".35"/>
        <rect x="222" y="318" width="112" height="9" rx="4.5" fill="#8C9B8C" opacity=".25"/>
        <circle cx="303" cy="78" r="2" fill="#7A837C"/>
      </g>
      <g transform="rotate(26 465 275)">
        <rect x="451" y="147" width="19" height="238" rx="9.5" fill="#F6EFE2" stroke="#6F6E63" stroke-width="2"/>
        <path d="M451 374h19l-9.5 28-9.5-28Z" fill="#383B36"/>
        <rect x="451" y="169" width="19" height="9" fill="#B8AE99"/>
        <path d="M451 343h19" stroke="#CFC4AE" stroke-width="2"/>
      </g>
      <defs>
        <linearGradient id="tabletScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#F2EFE5"/>
          <stop offset="1" stop-color="#DCE7DF"/>
        </linearGradient>
      </defs>
      <circle cx="161" cy="105" r="8" fill="#D2B879" opacity=".6"/>
    `,

    desk: `
      <g>
        <path d="M151 218l286-35 42 119-287 47-41-131Z" fill="#C99B6B" stroke="#5E4935" stroke-width="3"/>
        <path d="M151 218l286-35 42 119-287 47-41-131Z" fill="url(#woodGrain)" opacity=".55"/>
        <path d="M192 349l-9 41M439 302l10 41M169 361l7 10M430 314l12-8" stroke="#5E4935" stroke-width="8" stroke-linecap="round"/>
        <path d="M192 349l286-47" stroke="#8C6949" stroke-width="2" opacity=".55"/>
        <g transform="rotate(4 246 272)">
          <rect x="204" y="242" width="84" height="61" rx="3" fill="#E8DDC8" stroke="#4E463C" stroke-width="2"/>
          <path d="M216 254h58M216 266h42M216 278h49" stroke="#8D8778" stroke-width="2" opacity=".65"/>
          <path d="M220 242v61" stroke="#B5A58E" stroke-width="4"/>
        </g>
        <g transform="translate(394 239)">
          <path d="M0 8c0-17 10-30 26-30s26 13 26 30v48c0 17-10 30-26 30S0 73 0 56V8Z" fill="#F1E6D3" stroke="#4E463C" stroke-width="2"/>
          <path d="M52 18c20 3 25 16 20 27-4 9-13 12-20 11" fill="none" stroke="#4E463C" stroke-width="3"/>
          <path d="M10 13h33" stroke="#C9AF8A" stroke-width="2"/>
        </g>
        <g transform="translate(343 205)">
          <path d="M0 48c2-26 16-43 39-43 14 0 26 7 35 20l-10 31-64-8Z" fill="#E3764D" opacity=".9"/>
          <path d="M24 44c1-16 9-27 23-30" fill="none" stroke="#99AE86" stroke-width="3"/>
        </g>
        <path d="M224 241l67-8" stroke="#6D5238" stroke-width="2" opacity=".5"/>
      </g>
      <defs>
        <pattern id="woodGrain" width="44" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(7)">
          <path d="M0 12c11-8 22 8 33 0s22 4 33 0" fill="none" stroke="#A77B4F" stroke-width="1.5"/>
        </pattern>
      </defs>
    `
  };

  function render(product, options) {
    const opts = options || {};
    const categoryName = categoryNames[product.category] || '其他';
    const extraClass = opts.className || '';
    const badge = opts.badge === false ? '' : product.badge || 'CAMPUS PICK';

    if (product.cover) {
      return `
        <div class="art-frame art-photo art-${product.art} ${extraClass}">
          <img src="${product.cover}" alt="${escapeHtml(product.title)}" loading="lazy">
          <div class="art-photo-shade"></div>
          <div class="art-meta art-meta-photo">
            <span>${product.artCode || 'CAMPUS / PICK'}</span>
            <span>${categoryName}</span>
          </div>
          ${badge ? `<span class="art-stamp">${escapeHtml(badge)}</span>` : ''}
        </div>`;
    }

    const drawing = objects[product.art] || objects.camera;
    return `
      <div class="art-frame art-${product.art} tone-${product.tone} ${extraClass}">
        <div class="art-grid"></div>
        <div class="art-blob blob-a"></div>
        <div class="art-blob blob-b"></div>
        <div class="art-meta">
          <span>${product.artCode || 'CAMPUS / PICK'}</span>
          <span>${categoryName}</span>
        </div>
        <svg class="art-illustration" viewBox="0 0 600 440" role="img" aria-label="${escapeHtml(
          product.title
        )} 的插画">
          ${shadow}
          ${drawing}
        </svg>
        ${badge ? `<span class="art-stamp">${escapeHtml(badge)}</span>` : ''}
        <span class="art-corner">QH · EST. 2024</span>
      </div>`;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  QH.art = {
    render: render
  };
})();
