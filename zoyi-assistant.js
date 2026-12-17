
(function(){
  var widget = document.getElementById("zoyiWidget");
  if (!widget || widget.dataset.ready) return;
  widget.dataset.ready = "true";

  var toggle   = document.getElementById("zoyiToggle");
  var closeBtn = document.getElementById("zoyiClose");
  var form     = document.getElementById("zoyiForm");
  var input    = document.getElementById("zoyiInput");
  var messages = document.getElementById("zoyiMessages");
  var chips    = document.getElementById("zoyiChips");
  if (chips) chips.querySelectorAll('[data-zoyi-chip="prices"]').forEach(function(button){ button.remove(); });
  // Algunas páginas antiguas solo contienen el texto de los accesos rápidos.
  if(chips) chips.querySelectorAll("button").forEach(function(button) {
    if(button.dataset.zoyiChip) return;
    var actions={"fechas disponibles":"dates","excursiones":"excursion","tours":"tour",
      "reservas":"book","ubicacion":"location","hablar con una persona":"human"};
    var action=actions[normalize(button.textContent)];
    if(action) button.dataset.zoyiChip=action;
  });
  var waLink   = "https://wa.me/5492974432855";

  // -- Flujo guiado de consulta (lead) -------------------------------
  function consultationText() {
    var copy = {
      es: "Consultar las tarifas vigentes y disponibilidad vía WhatsApp: [[LINK:2974432855 (oficina)|https://wa.me/5492974432855]] · [[LINK:2976238811 (gerencia)|https://wa.me/5492976238811]].",
      en: "Ask about current rates and availability on WhatsApp: [[LINK:2974432855 (office)|https://wa.me/5492974432855]] · [[LINK:2976238811 (management)|https://wa.me/5492976238811]].",
      pt: "Consulte as tarifas atuais e a disponibilidade pelo WhatsApp: [[LINK:2974432855 (escritório)|https://wa.me/5492974432855]] · [[LINK:2976238811 (gerência)|https://wa.me/5492976238811]].",
      ko: "현재 요금과 예약 가능 여부는 WhatsApp으로 문의해 주세요. [[LINK:2974432855 (사무실)|https://wa.me/5492974432855]] · [[LINK:2976238811 (관리팀)|https://wa.me/5492976238811]].",
    };
    return copy[getLang()] || copy.es;
  }
  function reservationPolicy() {
    var copy = {
      es: "Para consultar una reserva, comunicate con la oficina por WhatsApp: [[LINK:Consultar por WhatsApp|https://wa.me/5492974432855]]. La oficina te informará las condiciones vigentes de confirmación, pago, cambios y cancelaciones aplicables a la actividad elegida. Zoyi brinda información; las reservas se gestionan directamente con la oficina.",
      en: "To inquire about a booking, contact the office on WhatsApp: [[LINK:Ask on WhatsApp|https://wa.me/5492974432855]]. The office will explain the confirmation, payment, change and cancellation terms for your chosen activity. Zoyi provides information. The office handles bookings.",
      pt: "Para consultar uma reserva, fale com o escritório pelo WhatsApp: [[LINK:Consultar pelo WhatsApp|https://wa.me/5492974432855]]. O escritório informa as condições de confirmação, pagamento, alterações e cancelamento da atividade escolhida. Zoyi fornece informações. As reservas são feitas diretamente com o escritório.",
      ko: "예약 문의는 사무실로 연락해 주세요. [[LINK:WhatsApp으로 문의하기|https://wa.me/5492974432855]]. 사무실에서 선택하신 활동의 예약 확정, 결제, 변경 및 취소 조건을 안내해 드립니다. Zoyi는 정보를 제공하며 예약은 사무실에서 직접 처리합니다.",
    };
    return copy[getLang()] || copy.es;
  }
  function showReservationPolicy(){ addMessage(reservationPolicy(),"bot"); }
  if(chips) chips.querySelectorAll("button").forEach(function(button){
    if(button.dataset.zoyiChip==="book" || /reserv|booking/i.test(button.textContent)){
      button.textContent="Pol\u00edticas de reserva";
      button.removeAttribute("data-i18n");
      button.dataset.zoyiChip="book";
    }
  });
  var leadDraft = null; // {producto, personas, fecha, nombre, telefono, step}
  var LEAD_STEP = { PERSONAS:"personas", FECHA:"fecha", CONTACTO:"contacto", CONFIRMAR:"confirmar" };

  function getLang(){ return document.documentElement.lang || 'es'; }

  function localize(value) {
    return window.ZoyenLocale?.translate(value) ?? value;
  }

  var UI = {
    es: {
      greeting: "Hola, soy Zoyi. Puedo responder sobre excursiones, tours, consulta de tarifas por WhatsApp, consulta de disponibilidad, cupos, ubicación e itinerarios. Solo te paso con una persona si me lo pedís.",
      fallback: "Preguntame por fechas, disponibilidad, excursiones, tours, ubicación o reservas.",
      helpFull: "Puedo ayudarte con: fechas disponibles, consulta de tarifas por WhatsApp, cupos, excursiones, tours de autor, ubicación, itinerarios PDF y cómo reservar. Probá: 'fechas para Patagonia Inédita' o '?qué excursión me recomendás'.",
      humanAns: function(){ return consultationText(); },
      datesAsk: "¿Sobre qué excursión o tour querés consultar fechas disponibles?",
      datesBase: "La disponibilidad se consulta según la experiencia elegida. En la página de cada experiencia encontrás duración, recorrido e inclusiones.",
      datesExtra: function(p){ return " Para " + p.name + ": " + p.duration + ". " + p.summary; },
      datesCta: " Si querés consultar, tocá Consultar, elegí experiencia, cantidad de personas y fecha tentativa.",
      pricesPer: "Tarifas vigentes por WhatsApp.",
      pricesAll: "Tarifas vigentes por WhatsApp.",
      resAnswer: "Decime qué tour o excursión te interesa y te voy preguntando cantidad de personas y fecha tentativa. Al final armamos un resumen y seguimos por WhatsApp para confirmar precio, fecha y cupo.",
      locAnswer: "Zoyen Turismo está en Perito Moreno, Santa Cruz, Patagonia Argentina. Salen excursiones a Cueva de las Manos, Parque Patagonia, Ruta 41, Lago Posadas y Carretera Austral.",
      compareAnswer: "Para poco tiempo: excursiones de día · Cueva de las Manos, Capillas de Mármol, Ruta 41, Lago Posadas o Parque Patagonia. Para viaje completo: Patagonia Inédita (5 días), o Carretera Austral (9 días). Arqueología: Cueva o Charcamata. Navegación: Capillas. Ruta escénica: Ruta 41 o Lago Posadas.",
      wellnessAnswer: "Tenemos una línea de Nuevas Experiencias con dos propuestas: Off Road 4x4 (salidas con tu propia camioneta por caminos alternativos) y Viajes con Sentido (retiros introspectivos de fin de semana o una semana, con terapias como Reiki, Grounding y Biodescodificación). Más info en nuevas-experiencias.html.",
      agencyAnswer: "Zoyen Turismo es una agencia local de Perito Moreno, Santa Cruz, legajo 15.625. Diseña excursiones y tours de autor en Patagonia.",
      pdfBase: "Los tours con PDF descargable son Patagonia Inédita y Carretera Austral. En cada página hay un botón de descarga.",
      pdfProduct: function(p){ return "El itinerario PDF de " + p.name + " se descarga desde su página."; },
      listExc: "Excursiones de día o medio día disponibles: ",
      listTours: "Tours de autor disponibles: ", listToursSuffix: " Ambos tienen itinerario PDF descargable.",
      verMas: "Ver más",
      capacity: " personas",
      kw: { human:["persona","humano","asesor","hablar con alguien","whatsapp","teléfono","email","mail","contactar","contacto directo"], dates:["fecha","fechas","disponible","disponibilidad","cupos","cuando","calendario"], prices:["precio","precios","tarifa","tarifas","valor","valores","cuanto","sale","costo"], book:["reservar","reserva","reservas","seña","pago"], location:["ubicación","ubicación","dónde están","dirección","perito moreno","santa cruz","cómo llegar"], pdf:["itinerario","pdf","descargar","programa","recorrido"], excursion:["excursion","excursiones","paseos","salidas","día completo","medio día"], tour:["tour","tours","autor","varios días","viaje completo","paquete"], compare:["recomendas","recomendacion","conviene","diferencia","comparar","mejor","cual elijo"], wellness:["bienestar","wellness","yoga","masajes"], agency:["zoyen","agencia","legajo","quiénes son"] }
    },
    en: {
      greeting: "Hi, I\'m Zoyi. I can answer questions about excursions, tours, availability, rates via WhatsApp and itineraries. Just ask!",
      fallback: "Ask me about dates, availability, excursions, tours or bookings.",
      helpFull: "I can help with: available dates, rates via WhatsApp, group sizes, excursions, author tours, location, PDF itineraries and how to book. Try: \'dates for Patagonia Inédita\' or \'which excursion do you recommend\'.",
      humanAns: function(){ return consultationText(); },
      datesAsk: "Which excursion or tour would you like to check availability for",
      datesBase: "Bookings allow you to choose any date from today onwards. Real availability is confirmed by date, excursion and group size.",
      datesExtra: function(p){ return " For " + p.name + " capacity is up to " + p.capacity + " people."; },
      datesCta: " To inquire, tap Book, choose your experience, group size and tentative date.",
      pricesPer: "Tarifas vigentes por WhatsApp.",
      pricesAll: "Tarifas vigentes por WhatsApp.",
      resAnswer: "Tell me which tour or excursion you're interested in and I'll ask for the number of people and a tentative date. We'll wrap up with a summary and continue with Zoyi to confirm price, date and availability.",
      locAnswer: "Zoyen Turismo is based in Perito Moreno, Santa Cruz, Argentine Patagonia. Excursions depart to Cueva de las Manos, Parque Nacional Patagonia, Ruta 41, Lake Posadas and Carretera Austral.",
      compareAnswer: "Short on time Day excursions: Cueva de las Manos, Capillas y Catedrales de Mármol, Ruta 41, Lake Posadas or Parque Nacional Patagonia. Full trip: Patagonia Inédita (5 days), or Carretera Austral (9 days). Archaeology: Cueva de las Manos or Charcamata. Navigation: Capillas y Catedrales de Mármol. Scenic: Ruta 41 or Lake Posadas.",
      wellnessAnswer: "We have a New Experiences line with two proposals: Off Road 4x4 (guided outings with your own vehicle on alternative routes) and Journeys with Purpose (weekend or week-long introspective retreats, with therapies like Reiki, Grounding and Biodecoding). More info at nuevas-experiencias.html.",
      agencyAnswer: "Zoyen Turismo is a local agency from Perito Moreno, Santa Cruz, license 15.625. We design excursions and author tours in Patagonia.",
      pdfBase: "Downloadable PDF itineraries: Patagonia Inédita and Carretera Austral. Each page has a download button.",
      pdfProduct: function(p){ return "The PDF itinerary for " + p.name + " can be downloaded from its page."; },
      listExc: "Available day and half-day excursions: ",
      listTours: "Available author tours: ", listToursSuffix: " Both have downloadable PDF itineraries.",
      verMas: "See more",
      capacity: " people",
      kw: { human:["person","human","agent","talk to someone","whatsapp","phone","email","contact"], dates:["date","dates","available","availability","spots","when","calendar"], prices:["price","prices","rate","cost","how much","fee"], book:["book","booking","reserve","reservation","payment","deposit"], location:["location","where","address","perito moreno","santa cruz","how to get"], pdf:["itinerary","pdf","download","program","route"], excursion:["excursion","excursions","day trip","half day"], tour:["tour","tours","author","multi-day","full trip","package"], compare:["recommend","best","difference","compare","which","what should"], wellness:["wellness","yoga","massage"], agency:["zoyen","agency","license","about"] }
    },
    pt: {
      greeting: "Olá, sou Zoyi. Posso responder sobre excursões, tours, disponibilidade, tarifas pelo WhatsApp e itinerários. É só perguntar!",
      fallback: "Me pergunte sobre datas, disponibilidade, preços, excursões, tours ou reservas.",
      helpFull: "Posso ajudar com: datas disponíveis, tarifas pelo WhatsApp, vagas, excursões, tours de autor, localização, itinerários PDF e como reservar.",
      humanAns: function(){ return consultationText(); },
      datesAsk: "Sobre qual excursão ou tour você quer consultar disponibilidade",
      datesBase: "As reservas permitem escolher qualquer data a partir de hoje. Disponibilidade confirmada por data, excursão e vagas.",
      datesExtra: function(p){ return " Para " + p.name + " a capacidade ? de até " + p.capacity + " pessoas."; },
      datesCta: " Para consultar, toque em Reservar, escolha experiência, quantidade de pessoas e data tentativa.",
      pricesPer: "Tarifas vigentes por WhatsApp.",
      pricesAll: "Tarifas vigentes por WhatsApp.",
      resAnswer: "Me diga qual tour ou excursão te interessa e vou perguntar a quantidade de pessoas e uma data tentativa. No final, fazemos um resumo e seguimos pelo WhatsApp para confirmar preço, data e disponibilidade.",
      locAnswer: "Zoyen Turismo fica em Perito Moreno, Santa Cruz, Patagônia Argentina. Excursões partem para Cueva de las Manos, Parque Patagonia, Rota 41, Lago Posadas e Carretera Austral.",
      compareAnswer: "Com pouco tempo, excursões de dia: Cueva de las Manos, Capillas de Mármol, Rota 41, Lago Posadas ou Parque Patagonia. Viagem completa: Patagonia Inédita (5 dias), ou Carretera Austral (9 dias).",
      wellnessAnswer: "Temos uma linha de Novas Experiências com duas propostas: Off Road 4x4 (saídas com sua própria caminhonete por caminhos alternativos) e Viagens com Sentido (retiros introspectivos de fim de semana ou de uma semana, com terapias como Reiki, Grounding e Biodescodificação). Mais informações em nuevas-experiencias.html.",
      agencyAnswer: "Zoyen Turismo é uma agência local de Perito Moreno, Santa Cruz, licença 15.625. Projetamos excursões e tours de autor na Patagônia.",
      pdfBase: "Tours com PDF para download: Patagonia Inédita e Carretera Austral. Cada página tem botão de download.",
      pdfProduct: function(p){ return "O PDF de " + p.name + " pode ser baixado na sua página."; },
      listExc: "Excursões de dia e meio dia disponíveis: ",
      listTours: "Tours de autor disponíveis: ", listToursSuffix: " Ambos têm itinerários PDF para download.",
      verMas: "Ver mais",
      capacity: " pessoas",
      kw: { human:["pessoa","humano","agente","falar com alguem","whatsapp","telefone","email","contato"], dates:["data","datas","disponivel","disponibilidade","vagas","quando","calendario"], prices:["preco","precos","tarifa","valor","quanto","custo"], book:["reservar","reserva","sinal","pagamento"], location:["localizacao","onde","endereco","perito moreno","santa cruz","como chegar"], pdf:["itinerario","pdf","baixar","programa"], excursion:["excursao","excursões","passeio","dia inteiro","meio dia"], tour:["tour","tours","autor","varios días","pacote"], compare:["recomenda","melhor","diferenca","comparar","qual"], wellness:["bem-estar","wellness","yoga","massagem"], agency:["zoyen","agencia","licenca","quem sao"] }
    },
    ko: {
      greeting: "안녕하세요, 저는 Zoyi입니다. 투어, 예약 가능 여부, 가격(ARS), 일정에 대해 답변드릴 수 있습니다. 무엇이든 물어보세요!",
      fallback: "날짜, 가능 여부, 가격, 투어 또는 예약에 대해 질문하세요.",
      helpFull: "도와드릴 수 있는 내용: 예약 가능 날짜, ARS 가격, 인원, 투어, 위치, PDF 일정 및 예약 방법.",
      humanAns: function(){ return consultationText(); },
      datesAsk: "어떤 투어의 가능 날짜를 확인하시겠어요",
      datesBase: "오늘부터 원하는 날짜를 선택할 수 있습니다. 실제 가능 여부는 날짜, 투어, 인원에 따라 확인됩니다.",
      datesExtra: function(p){ return " " + p.name + " 정원: 최대 " + p.capacity + "명."; },
      datesCta: " 문의하려면 예약 버튼을 누르고 투어, 인원, 예상 날짜를 선택하세요.",
      pricesPer: "Tarifas vigentes por WhatsApp.",
      pricesAll: "Tarifas vigentes por WhatsApp.",
      resAnswer: "관심 있는 투어나 투어를 알려주시면 인원수와 예상 날짜를 물어보겠습니다. 마지막에 요약을 정리하고 왓츠앱으로 가격, 날짜, 예약 가능 여부를 확인합니다.",
      locAnswer: "Zoyen Turismo는 아르헨티나 파타고니아 산타크루스주 페리토 모레노에 있습니다. Cueva de las Manos, Parque Nacional Patagonia, 41번 도로, 포사다스 호수, Carretera Austral로 투어가 출발합니다.",
      compareAnswer: "시간이 부족할 때 당일 투어: Cueva de las Manos, Capillas de Mármol, 41번 도로, 포사다스 호수 또는 Parque Nacional Patagonia. 전체 여행: Patagonia Inédita(5일), 또는 Carretera Austral(9일). 고고학: Cueva de las Manos 또는 Charcamata. 항해: Capillas de Mármol. 경치 도로: 41번 도로 또는 포사다스 호수.",
      wellnessAnswer: "두 가지 새로운 경험이 있습니다: 오프로드 4x4(자신의 차량으로 대체 경로를 달리는 가이드 투어)와 의미 있는 여행(레이키, 그라운딩, 바이오디코딩 같은 치료법이 포함된 주말 또는 일주일간의 내면 여행 리트릿). 자세한 내용은 nuevas-experiencias.html에서 확인하세요.",
      agencyAnswer: "Zoyen Turismo는 산타크루스주 페리토 모레노의 현지 여행사로, 면허 번호는 15.625입니다. 파타고니아에서 투어와 오서 투어를 설계합니다.",
      pdfBase: "PDF 일정 다운로드가 가능한 투어: Patagonia Inédita 및 Carretera Austral. 각 페이지에 다운로드 버튼이 있습니다.",
      pdfProduct: function(p){ return p.name + "의 PDF 일정은 해당 페이지에서 다운로드할 수 있습니다."; },
      listExc: "이용 가능한 당일 및 반나절 투어: ",
      listTours: "이용 가능한 오서 투어: ", listToursSuffix: " 두 투어 모두 PDF 일정 다운로드가 가능합니다.",
      verMas: "더 보기",
      capacity: "명",
      kw: { human:["사람","상담원","대화","연락","whatsapp","전화","메일","문의"], dates:["날짜","가능","예약가능","일정","언제","캘린더"], prices:["가격","요금","비용","얼마","금액"], book:["예약","결제","보증금"], location:["위치","어디","주소","페리토 모레노","산타크루스","오는 방법"], pdf:["일정","pdf","다운로드","프로그램"], excursion:["투어","당일","반나절"], tour:["오서투어","여러날","패키지"], compare:["추천","비교","차이","어떤","가"], wellness:["웰니스","요가","마사지"], agency:["조옌","에이전시","면허"] }
    }
  };

  var excursiones = [
    {id:"cueva", name:"Cueva de las Manos", aliases:["cueva","cuevas","manos","cueva manos","cueva de manos","pinturas","pinturas rupestres","arqueologia","arqueología","río Pinturas","rio pinturas"], duration:"día completo", capacity:14, type:"excursion", summary:"Salidas desde Los Antiguos o Perito Moreno. Sitio arqueológico Patrimonio Mundial, con pinturas rupestres de más de 9.000 años.", includes:"Traslado, chofer/guía, vianda completa e ingreso al Parque Provincial Cueva de las Manos y Parque Patagonia.", url:"excursion-cueva-de-las-manos.html"},
    {id:"capillas", name:"Capillas y Catedrales de Mármol", aliases:["capillas","capilla","marmol","mármol","catedrales","catedrales de marmol","capillas de marmol","capillas y catedrales","general carrera","lago general carrera","chile"], duration:"día completo", capacity:14, type:"excursion", summary:"navegación por el Lago General Carrera para ver formaciones de mármol. Solo salidas grupales ida y vuelta en el día.", includes:"Traslados, guía, coffee break, navegación y almuerzo incluido con bebida sin alcohol. Importante: si se deniega el paso a Chile por falta de documentación vigente o en regla, la devolución será del 50% del valor del tour.", url:"excursion-capillas-de-marmol.html"},
    {id:"posadas", name:"Lago Posadas y Ruta Escénica 41", aliases:["posadas","lago posadas","ruta 41","ruta escénica","ruta escenica","lago","meseta","4x4","lago posada"], duration:"día completo (12 hs)", capacity:14, type:"excursion", summary:"Vuelta a la Meseta por Ruta Escénica 41: 160 km hasta Lago Posadas, recorrido por los lagos y almuerzo picnic incluido con bebida.", includes:"Traslado en 4x4 con chofer/guía y almuerzo picnic con bebida sin alcohol.", url:"excursion-ruta41-lago-posadas.html"},
    {id:"zeballos", name:"Los Antiguos y Ruta Escénica 41", aliases:["zeballos","monte zeballos","ruta 41","ruta escénica 41","ruta escenica 41","los antiguos","antiguos","chacra","chacras"], duration:"día completo", capacity:14, type:"excursion", summary:"Salida por la mañana desde Perito Moreno y Los Antiguos. Desde los 200 m s. n. m. del Lago Buenos Aires hasta el bosque andino patagónico de lengas y ñires por Ruta Escénica 41. Vistas de los Andes, la Meseta del Lago Buenos Aires y Monte Zeballos, estancias ganaderas, paradas y caminatas cortas. Después del almuerzo, visita a La Ascensión, parte del Parque Nacional Patagonia, y a una chacra de fruta fina, dulces y licores locales.", includes:"Traslados con chofer/guía, almuerzo con bebida sin alcohol y visita a chacra en Los Antiguos.", url:"excursion-ruta41-los-antiguos.html"},
    {id:"charcamata", name:"Alero Charcamata", aliases:["charcamata","charca","alero","arte rupestre","pinturas charcamata"], duration:"día completo", capacity:14, type:"excursion", summary:"Arte rupestre de alrededor de 5.000 años. Salida desde Los Antiguos a las 08:00 hs y Perito Moreno a las 09:00 hs.", includes:"Traslado en 4x4 con chofer/guía especializado y vianda para almuerzo.", url:"excursion-alero-charcamata.html"},
    {id:"parque",   name:"Portal Cañadón Pinturas - Parque Patagonia",  aliases:["parque","parque patagonia","portal canadon","cañadon pinturas","canadon pinturas","canadon","cañadon","can","pinturas","portal","senderos","파타고니아 공"], duration:"5/6 hs desde Perito Moreno; aproximadamente 7 hs desde Los Antiguos", capacity:14, type:"excursion", summary:"senderos, fauna, geología y vistas del noroeste de Santa Cruz.", includes:"Traslado en 4x4 o minibús con guía y merienda. No incluye almuerzo.", url:"excursion-parque-patagonia.html"},
  ];
  var tours = [
    {"id": "patagonia", "name": "Patagonia Inédita", "aliases": ["patagonia inedita", "inedita", "tour patagonia", "파타고니아 인에디타"], "duration": "5 días / 4 noches", "type": "tour", "pdf": "assets/pdfs/patagonia-inedita-itinerario.pdf?v=2027-1", "summary": "Desde el aeropuerto de Comodoro Rivadavia viajamos en minibús a Perito Moreno para recorrer el noroeste de Santa Cruz y cruzar a Chile.", "includes": "Recepción en el aeropuerto de Comodoro Rivadavia, minibús privado a Perito Moreno y traslado al aeropuerto al finalizar. 4 noches con desayuno en Perito Moreno o Los Antiguos. Hoteles Cueva de las Manos, Americano o Mirador Uendeunk, según disponibilidad. Cueva de las Manos y Parque Patagonia con entrada y vianda. Los Antiguos, Ruta Escénica 41 y Estancia La Ascensión. Navegación a las Capillas y Catedrales de Mármol en Chile. Guía especializado y todos los almuerzos, en restaurante o con vianda según el recorrido.", "url": "patagonia-inedita.html"},
    {"id": "carretera", "name": "Carretera Austral", "aliases": ["carretera austral", "austral", "aysén", "cochrane", "puerto río tranquilo", "caleta tortel", "coyhaique", "circuito binacional", "카레테라 아우스트랄"], "duration": "9 días / 8 noches", "type": "tour", "pdf": "assets/pdfs/carretera-austral-itinerario.pdf?v=2027-1", "summary": "Desde Comodoro Rivadavia cruzamos a Chile por Chile Chico. El recorrido une Cochrane, Caleta Tortel, Puerto Río Tranquilo y Coyhaique antes del regreso por Paso Huemules.", "includes": "Traslados con chofer y guía desde y hasta el aeropuerto de Comodoro Rivadavia, incluidos los traslados a las navegaciones. Guías locales y navegación a Isla de los Muertos. Excursión de día completo a Laguna San Rafael y Glaciar Exploradores. Navegación a las Capillas y Catedrales de Mármol. 7 almuerzos con plato principal, postre y bebida sin alcohol. 8 noches en hotel o cabaña con baño privado y desayuno.", "url": "carretera-austral.html"},
  ];
  function applyEditableTourConfigToZoyi() {
    var cfg = {};
    try { cfg = getTourConfig(); } catch(e) { cfg = {}; }
    var map = {
      patagonia: 'patagonia_inedita',
      carretera: 'carretera_austral',
      circuito_binacional: 'circuito_binacional_patagonia_inexplorada'
    };
    tours.forEach(function(t){
      var src = cfg[map[t.id]];
      if(!src || programs[t.id]) return;
      if(src.name) t.name = src.name;
      if(src.duration) t.duration = src.duration;
      if(Number(src.capacity) > 0) t.capacity = Number(src.capacity);
    });
  }
  var programs = {
  "patagonia": {
    "es": "Patagonia Inédita · 5 días / 4 noches\nSalidas 2027 · 19–23 FEB · 24–28 FEB · 5–9 MAR · 15–19 MAR · 17–21 ABR\nDesde el aeropuerto de Comodoro Rivadavia viajamos en minibús a Perito Moreno para recorrer el noroeste de Santa Cruz y cruzar a Chile.\nGuía especializado y todos los almuerzos, en restaurante o con vianda según el recorrido. 4 noches con desayuno en Perito Moreno o Los Antiguos. Hoteles Cueva de las Manos, Americano o Mirador Uendeunk, según disponibilidad.\nAntes de comprar los pasajes, confirmá con Zoyen el aeropuerto de regreso.\nNo incluye aéreos.",
    "en": "Patagonia Inédita · 5 days / 4 nights\n2027 departures · 19–23 FEB · 24–28 FEB · 5–9 MAR · 15–19 MAR · 17–21 APR\nFrom Comodoro Rivadavia airport we head to Perito Moreno to explore northwestern Santa Cruz and cross into Chile.\nSpecialist guide and all lunches, packed or in restaurants. 4 nights with breakfast in Perito Moreno or Los Antiguos at Cueva de las Manos, Americano or Mirador Uendeunk, subject to availability.\nConfirm your departure airport with Zoyen before buying flights.\nFlights not included.",
    "pt": "Patagonia Inédita · 5 dias / 4 noites\nSaídas 2027 · 19–23 FEB · 24–28 FEB · 5–9 MAR · 15–19 MAR · 17–21 ABR\nDo aeroporto de Comodoro Rivadavia seguimos a Perito Moreno para explorar o noroeste de Santa Cruz e cruzar para o Chile.\nGuia especializado e todos os almoços, em restaurante ou para viagem. 4 noites com café da manhã em Perito Moreno ou Los Antiguos nos hotéis Cueva de las Manos, Americano ou Mirador Uendeunk, conforme disponibilidade.\nConfirme o aeroporto de volta com a Zoyen antes de comprar as passagens.\nVoos não incluídos.",
    "ko": "Patagonia Inédita · 5일 / 4박\n2027년 출발일 · 2월 19–23일 · 2월 24–28일 · 3월 5–9일 · 3월 15–19일 · 4월 17–21일\n코모도로 리바다비아 공항에서 페리토 모레노로 이동해 산타크루스 북서부와 칠레를 여행합니다.\n전문 가이드와 매일 점심 식사 또는 도시락. 페리토 모레노 또는 로스 안티구오스에서 조식 포함 4박. 예약 상황에 따라 Cueva de las Manos, Americano 또는 Mirador Uendeunk에 숙박합니다.\n항공권 구매 전에 Zoyen에 귀국편 공항을 확인하세요.\n항공권 불포함."
  },
  "carretera": {
    "es": "Carretera Austral · 9 días / 8 noches\nSalidas 2027 · 15–23 MAR · 9–17 ABR\nDesde Comodoro Rivadavia cruzamos a Chile por Chile Chico. El recorrido une Cochrane, Caleta Tortel, Puerto Río Tranquilo y Coyhaique antes del regreso por Paso Huemules.\n8 noches en hotel o cabaña con baño privado y desayuno. 7 almuerzos con plato principal, postre y bebida sin alcohol.\nCenas de los días 1 a 6 y 8. Consultá por la del día 7.\nNo incluye aéreos.",
    "en": "Carretera Austral · 9 days / 8 nights\n2027 departures · 15–23 MAR · 9–17 APR\nFrom Comodoro Rivadavia, cross into Chile via Chile Chico. Visit Cochrane, Caleta Tortel, Puerto Río Tranquilo and Coyhaique before returning via Paso Huemules.\n8 nights in hotels or cabins with private bathrooms and breakfast. 7 lunches with a main course, dessert and a soft drink.\nDinner on days 1–6 and 8. Check day 7 with Zoyen.\nFlights not included.",
    "pt": "Carretera Austral · 9 dias / 8 noites\nSaídas 2027 · 15–23 MAR · 9–17 ABR\nSaída de Comodoro Rivadavia rumo a Chile Chico, Cochrane, Caleta Tortel, Puerto Río Tranquilo e Coyhaique. Retorno pelo Paso Huemules.\n8 noites em hotel ou cabana com banheiro privativo e café da manhã. 7 almoços com prato principal, sobremesa e bebida sem álcool.\nJantares dos dias 1 a 6 e 8. Consulte sobre o dia 7.\nVoos não incluídos.",
    "ko": "Carretera Austral · 9일 / 8박\n2027년 출발일 · 3월 15–23일 · 4월 9–17일\n코모도로 리바다비아에서 칠레 치코를 거쳐 코크란, 칼레타 토르텔, 푸에르토 리오 트란킬로와 코이아이케를 방문하고 우에물레스 국경으로 돌아옵니다.\n전용 욕실과 조식이 포함된 호텔 또는 캐빈 8박. 점심 7회 제공. 메인 요리, 디저트 및 무알코올 음료 포함.\n1~6일차 및 8일차 저녁 식사. 7일차는 문의하세요.\n항공권 불포함."
  }
};
  function programAnswer(p,ui) {
    var copy = programs[p.id];
    return (copy[getLang()] || copy.es) + "\n" + productLinkTag(p,ui) +
      " · [[LINK:PDF 2027|" + p.pdf + "]]\n" + consultationText();
  }
  applyEditableTourConfigToZoyi();
  var allProducts = excursiones.concat(tours);

  function normalize(t){ return (t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/&middot;|\?/g," ").normalize("NFC").replace(/[^\p{L}\p{N}\s/.-]/gu," ").replace(/\s+/g," ").trim(); }
  function money(n){ return "$"+Number(n||0).toLocaleString("es-AR")+" AR p/p"; }
  function escapeHtml(s){
    return String(s||"").replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c;
    });
  }
  function formatZoyiText(text){
    return escapeHtml(text)
      .replace(/\[\[LINK:([^|\]]*)\|([^\]]*)\]\]/g,function(_,label,url){
        return '<a href="'+escapeHtml(url)+'" target="_blank" rel="noopener" class="zoyi-link">'+escapeHtml(label)+'</a>';
      })
      .replace(/\n/g,"<br>")
      .replace(/(^|<br>)([^<][^:<]{2,42}:)/g,'$1<span class="zoyi-answer-title">$2</span>')
      .replace(/<br>- /g,'<br><span class="zoyi-list-line">- ')
      .replace(/(<span class="zoyi-list-line">[^<]*(:<br>|$))/g,function(m){return m.replace(/<br>$/,'</span><br>');});
  }
  function productLinkTag(p,ui){
    if(!p||!p.url) return "";
    var label=(ui&&ui.verMas)||"Ver más";
    return "[[LINK:"+label+" - "+p.name+"|"+p.url+"]]";
  }
  function addMessage(text,who){
    if(!messages)return;
    var d=document.createElement("div");
    d.className="zoyi-msg "+who;
    if(who==="bot") d.innerHTML=formatZoyiText(text);
    else d.textContent=text;
    messages.appendChild(d);
    messages.scrollTop=messages.scrollHeight;
  }
  function choiceCopy(){
    var lang=getLang();
    return ({
      es:{type:"¿Qué querés consultar?",exc:"Excursiones",tour:"Tours de autor",pickExc:"Elegí una excursión:",pickTour:"Elegí un tour de autor:"},
      en:{type:"What would you like to check",exc:"Excursions",tour:"Author tours",pickExc:"Choose an excursion:",pickTour:"Choose an author tour:"},
      pt:{type:"O que você quer consultar",exc:"Excursões",tour:"Tours de autor",pickExc:"Escolha uma excursão:",pickTour:"Escolha um tour de autor:"},
      ko:{type:"무엇을 확인하시겠어요",exc:"당일 투어",tour:"작가 투어",pickExc:"여행을 선택하세요:",pickTour:"투어를 선택하세요:"}
    })[lang]||({type:"¿Qué querés consultar?",exc:"Excursiones",tour:"Tours de autor",pickExc:"Elegí una excursión:",pickTour:"Elegí un tour de autor:"});
  }
  function leadCopy(){
    var lang=getLang();
    return ({
      es:{
        askPersonas:"¿Para cuántas personas?", personasOptions:["1","2","3","4","5+"],
        askFecha:"¿Tenés una fecha tentativa?", fechaSkip:"Todavía no sé",
        fechaPlaceholder:"Escrib? una fecha o mes aproximado y envi?",
        askContacto:"Para que podamos contactarte, dejanos tu nombre y teléfono (ej: Juan Pérez, 1122334455)",
        contactoPlaceholder:"Nombre y teléfono",
        resumenTitle:"Así quedaría tu consulta:",
        resumenProducto:"Experiencia: ", resumenPersonas:"Personas: ", resumenFecha:"Fecha tentativa: ",
        resumenNombre:"Nombre: ", resumenTelefono:"Teléfono: ",
        confirmarBtn:"Continuar por WhatsApp →", editarBtn:"Volver a empezar",
        waMensaje:function(d){ return "Hola! Soy "+d.nombre+". Quiero consultar por "+d.producto+" para "+d.personas+" persona(s)."+(d.fecha ? " Fecha tentativa: "+d.fecha+".":"")+" Mi WhatsApp: "+d.telefono; },
        despuesWa:"Qued? tu consulta registrada. Te abrimos WhatsApp para cerrar la venta y coordinar precio, fecha y cupo."
      },
      en:{
        askPersonas:"How many people", personasOptions:["1","2","3","4","5+"],
        askFecha:"Do you have a tentative date", fechaSkip:"Not sure yet",
        fechaPlaceholder:"Type an approximate date or month and send",
        askContacto:"So we can contact you, please share your name and phone number (e.g. John Smith, 1122334455)",
        contactoPlaceholder:"Name and phone",
        resumenTitle:"Here's your inquiry:",
        resumenProducto:"Experience: ", resumenPersonas:"People: ", resumenFecha:"Tentative date: ",
        resumenNombre:"Name: ", resumenTelefono:"Teléfono: ",
        confirmarBtn:"Continue on WhatsApp →", editarBtn:"Start over",
        waMensaje:function(d){ return "Hello! I'm "+d.nombre+". I'd like to ask about "+d.producto+" for "+d.personas+" people."+(d.fecha ? " Tentative date: "+d.fecha+".":"")+" My WhatsApp: "+d.telefono; },
        despuesWa:"Your inquiry was saved. WhatsApp will open so we can close the sale and confirm price, date and availability."
      },
      pt:{
        askPersonas:"Para quantas pessoas", personasOptions:["1","2","3","4","5+"],
        askFecha:"Você tem uma data tentativa", fechaSkip:"Ainda não sei",
        fechaPlaceholder:"Digite uma data ou más aproximado e envie",
        askContacto:"Para que possamos contatar você, deixe seu nome e telefone (ex: João Silva, 1122334455)",
        contactoPlaceholder:"Nome e telefone",
        resumenTitle:"Assim ficaria sua consulta:",
        resumenProducto:"Experiência: ", resumenPersonas:"Pessoas: ", resumenFecha:"Data tentativa: ",
        resumenNombre:"Nome: ", resumenTelefono:"Teléfono: ",
        confirmarBtn:"Continuar por WhatsApp →", editarBtn:"Começar de novo",
        waMensaje:function(d){ return "Ol?! Sou "+d.nombre+". Quero consultar sobre "+d.producto+" para "+d.personas+" pessoa(s)."+(d.fecha ? " Data tentativa: "+d.fecha+".":"")+" Meu WhatsApp: "+d.telefono; },
        despuesWa:"Sua consulta foi registrada. Vamos abrir o WhatsApp para fechar a venda e confirmar preço, data e disponibilidade."
      },
      ko:{
        askPersonas:"몇 명이신가요", personasOptions:["1","2","3","4","5+"],
        askFecha:"예상 날짜가 있으신가요", fechaSkip:"아직 모르겠어요",
        fechaPlaceholder:"대략적인 날짜나 월을 입력하고 전송하세요",
        askContacto:"연락을 위해 이름과 전화번호를 알려주세요 (예: 홍길동, 1122334455)",
        contactoPlaceholder:"이름과 전화번호",
        resumenTitle:"문의 내용은 다음과 같습니다:",
        resumenProducto:"투어: ", resumenPersonas:"인원: ", resumenFecha:"예상 날짜: ",
        resumenNombre:"이름: ", resumenTelefono:"전화번호: ",
        confirmarBtn:"왓츠앱으로 계속하기 ?", editarBtn:"다시 시작",
        waMensaje:function(d){ return "안녕하세요! "+d.nombre+"입니다. "+d.producto+"에 대해 "+d.personas+"명 기준으로 문의하고 싶습니다."+(d.fecha ? " 예상 날짜: "+d.fecha+".":"")+" 제 왓츠앱: "+d.telefono; },
        despuesWa:"문의가 등록되었습니다. 판매 확정과 가격, 날짜, 가능 여부 확인을 위해 WhatsApp을 열어드립니다."
      }
    })[lang]||null;
  }
  function addChoices(prompt,options,intent){
    if(!messages)return;
    var d=document.createElement("div");
    d.className="zoyi-msg bot";
    var title=document.createElement("div");
    title.textContent=prompt;
    d.appendChild(title);
    var wrap=document.createElement("div");
    wrap.className="zoyi-options";
    options.forEach(function(option){
      var b=document.createElement("button");
      b.type="button";
      b.className="zoyi-option";
      b.textContent=option.label;
      b.dataset.zoyiAction=option.action;
      b.dataset.zoyiValue=option.value;
      b.dataset.zoyiIntent=intent;
      wrap.appendChild(b);
    });
    d.appendChild(wrap);
    messages.appendChild(d);
    messages.scrollTop=messages.scrollHeight;
  }
  function showTypeChoices(intent){
    var c=choiceCopy(), lang=getLang(), ui=UI[lang]||UI.es;
    addChoices(intent==="dates" ? (ui.datesAsk||c.type) : c.type,[
      {label:c.exc,action:"type",value:"excursion"},
      {label:c.tour,action:"type",value:"tour"}
    ],intent);
  }
  function showProductChoices(intent,type){
    var c=choiceCopy(), list=type==="tour" ? tours : excursiones;
    addChoices(type==="tour" ? c.pickTour : c.pickExc,list.map(function(p){
      return {label:p.name,action:"product",value:p.id};
    }),intent);
  }
  function selectedProductAnswer(intent,id){
    var lang=getLang(),ui=UI[lang]||UI.es;
    var p=allProducts.find(function(item){return item.id===id;});
    if(!p)return ui.fallback;
    if(intent==="prices")return p.name+"\n"+consultationText();
    if(intent==="dates")return availabilityProductAnswer(p,ui);
    return productSummary(p,ui);
  }

  // -- Flujo guiado de consulta (lead) -------------------------------
  function startLeadFlow(productId){ showReservationPolicy(); return;
    var p=allProducts.find(function(item){return item.id===productId;});
    if(!p)return;
    leadDraft={ producto:p.name, productoKey:p.id, personas:"", fecha:"", nombre:"", telefono:"", step:LEAD_STEP.PERSONAS };
    showLeadPersonas();
  }
  function showLeadPersonas(){
    var lc=leadCopy(); if(!lc)return;
    addChoices(lc.askPersonas, lc.personasOptions.map(function(n){
      return {label:n, action:"lead-personas", value:n};
    }), "lead");
  }
  function showLeadFecha(){
    var lc=leadCopy(); if(!lc)return;
    addChoices(lc.askFecha, [{label:lc.fechaSkip, action:"lead-fecha-skip", value:""}], "lead");
    if(input){ input.placeholder=lc.fechaPlaceholder; input.dataset.zoyiLeadField="fecha"; input.focus(); }
  }
  function showLeadContacto(){
    var lc=leadCopy(); if(!lc)return;
    addMessage(lc.askContacto,"bot");
    if(input){ input.placeholder=lc.contactoPlaceholder; input.dataset.zoyiLeadField="contacto"; input.focus(); }
  }
  function showLeadResumen(){
    var lc=leadCopy(); if(!lc||!leadDraft)return;
    var lines=[lc.resumenTitle,
      lc.resumenProducto+leadDraft.producto,
      lc.resumenPersonas+leadDraft.personas
    ];
    if(leadDraft.fecha) lines.push(lc.resumenFecha+leadDraft.fecha);
    lines.push(lc.resumenNombre+leadDraft.nombre);
    lines.push(lc.resumenTelefono+leadDraft.telefono);
    addMessage(lines.join("\n"),"bot");
    addChoices("", [
      {label:lc.confirmarBtn, action:"lead-confirmar", value:"go"},
      {label:lc.editarBtn, action:"lead-reset", value:"reset"}
    ], "lead");
    leadDraft.step=LEAD_STEP.CONFIRMAR;
  }
  function parseContacto(raw){
    var parts=String(raw||"").split(",");
    if(parts.length>=2){
      return { nombre:parts[0].trim(), telefono:parts.slice(1).join(",").trim() };
    }
    var m=String(raw||"").match(/(\+[\d\s\-()]{6,})/);
    if(m){
      return { nombre:String(raw||"").replace(m[0],"").trim() || "-", telefono:m[0].trim() };
    }
    return { nombre:String(raw||"").trim() || "-", telefono:"" };
  }
  function readReservas(){
    try { var saved=localStorage.getItem('zyt_reservas')||sessionStorage.getItem('zyt_reservas')||'[]'; var arr=JSON.parse(saved); return Array.isArray(arr)?arr:[]; } catch(e){ return []; }
  }
  function writeReservas(arr){
    try { localStorage.setItem('zyt_reservas',JSON.stringify(arr||[])); } catch(e){}
    try { sessionStorage.setItem('zyt_reservas',JSON.stringify(arr||[])); } catch(e){}
  }
  function confirmarLead(){
    if(!leadDraft)return;
    var lc=leadCopy();
    var ahora=new Date().toLocaleString('es-AR');
    var reservas=readReservas();
    var nueva={
      id: Date.now(), nombre: leadDraft.nombre, tel: leadDraft.telefono, email:'',
      excursionKey: leadDraft.productoKey, excursion: leadDraft.producto,
      fecha: leadDraft.fecha||'', personas: leadDraft.personas,
      asientos:'', senia:0, estado:'consulta',
      tipoConsulta:'whatsapp_click', leadType:'zoyi_chat', inquiryType:'whatsapp_click',
      origen:'zoyi', canalCierre:'whatsapp', whatsappClicked:true, whatsappClickedAt:ahora, notas:'Consulta vía Zoyi: '+leadDraft.personas+' persona(s)'+(leadDraft.fecha ? ', fecha tentativa '+leadDraft.fecha : '')+'. WhatsApp abierto por el visitante.',
      creado: ahora, ultimoIntento: ahora
    };
    reservas.push(nueva);
    writeReservas(reservas);
    if (window.ZoyenCloud && ZoyenCloud.ready) {
      ZoyenCloud.createReservation(nueva).then(function(result){
        if(result && result.ok){
          var current=readReservas(), local=current.find(function(r){return r.id===nueva.id;});
          if(local){ if(result.data&&result.data.id) local.cloudId=result.data.id; local.sincronizada=true; writeReservas(current); }
        }
      }).catch(function(error){
        console.error('No se pudo sincronizar la consulta de Zoyi:', error);
      });
    }
    var msg=lc.waMensaje(leadDraft);
    window.open(waLink+"?text="+encodeURIComponent(msg),"_blank","noopener");
    addMessage(lc.despuesWa,"bot");
    leadDraft=null;
    if(input){ input.placeholder=""; delete input.dataset.zoyiLeadField; }
  }
  function resetLeadFlow(){
    leadDraft=null;
    if(input){ input.placeholder=""; delete input.dataset.zoyiLeadField; }
    var lang=getLang(),ui=UI[lang]||UI.es;
    addMessage(ui.fallback,"bot");
  }

  function priceText(p){ return localize("Tarifas por WhatsApp"); }
  function formatDateIso(dateText,lang){
    var m=String(dateText||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m) return dateText;
    var d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));
    var locale=lang==="en" ? "en-US" : (lang==="pt" ? "pt-BR" : "es-AR");
    return d.toLocaleDateString(locale,{day:"numeric",month:"long",year:"numeric"});
  }
  function getProductDates(p){ return []; }
  function datesTextForProduct(p,ui){
    var dates=getProductDates(p), lang=getLang();
    if(dates.length){
      return "- " + localize("Fechas cargadas") + ": " + dates.map(function(d){return formatDateIso(d,lang);}).join(", ") + "\n";
    }
    if(p && p.type==="tour"){
      return "- " + localize("Fechas cargadas: consultar disponibilidad para una fecha tentativa.") + "\n";
    }
    return "- " + localize("Fechas: se coordinan según la fecha tentativa que indiques.") + "\n";
  }
  function availabilityProductAnswer(p,ui){
    if(programs[p.id]) return programAnswer(p,ui);
    var out = localize("Disponibilidad de {name}:").replace("{name}", p.name) + "\n";
    out += "- " + localize("Duración") + ": " + localize(p.duration) + "\n";
    out += datesTextForProduct(p,ui);
    out += "- " + localize("Tarifas") + ": " + consultationText() + "\n";
    out += "- " + localize("Recorrido") + ": " + localize(p.summary) + "\n";
    if(p.includes) out += "- " + localize("Incluye") + ": " + localize(p.includes) + "\n";
    out += localize("Para avanzar: tocá Consultar, elegí esta experiencia, cantidad de personas y una fecha tentativa. Zoyen confirma disponibilidad y condiciones por WhatsApp.");
    var link=productLinkTag(p,ui);
    if(link) out+="\n"+link;
    return out;
  }
  function dateAvailabilityAnswer(p,ui){
    if(p) return availabilityProductAnswer(p,ui);
    return (ui.datesAsk||"¿Sobre qué excursión o tour querés consultar fechas disponibles?");
  }
  function productLine(p,ui){ if(programs[p.id]) return (programs[p.id][getLang()] || programs[p.id].es).split("\n")[0]; return p.name+": "+localize(p.duration)+", "+priceText(p)+", "+p.capacity+(ui ? ui.capacity:" personas")+"."; }
  function productBullet(p,ui){ if(programs[p.id]) return (programs[p.id][getLang()] || programs[p.id].es).split("\n")[0]; return "- "+p.name+"\n  "+localize(p.duration)+" - "+priceText(p)+" - "+p.capacity+(ui ? ui.capacity:" personas"); }
  function productSummary(p,ui){
    if(programs[p.id]) return programAnswer(p,ui);
    var out=productBullet(p,ui)+"\n  "+localize(p.summary);
    if(p.includes) out+="\n  " + localize("Incluye") + ": "+localize(p.includes);
    var link=productLinkTag(p,ui);
    if(link) out+="\n"+link;
    return out;
  }
  function numberedSteps(text){ return String(text||"").replace(/\s*(\d\))/g,"\n$1").trim(); }
  function productSearchText(p){ return normalize([p.name,p.summary,p.includes].concat(p.aliases||[]).join(" ")); }
  function searchTokens(t){
    return normalize(t).split(" ").filter(function(w){
      return w.length>2 && ["que","del","los","las","una","uno","por","para","con","sobre","quiero","consultar","fecha","fechas","disponible","disponibilidad","tour","tours","excursion","excursiones"].indexOf(w)===-1;
    });
  }
  function closeToken(a,b){
    if(!a||!b)return false;
    if(a===b||a.indexOf(b)===0||b.indexOf(a)===0)return true;
    if(Math.abs(a.length-b.length)>2||a.length<5||b.length<5)return false;
    var m=a.length,n=b.length,prev=[],cur=[],i,j;
    for(j=0;j<=n;j++)prev[j]=j;
    for(i=1;i<=m;i++){
      cur=[i];
      for(j=1;j<=n;j++){
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
      }
      prev=cur;
    }
    return prev[n]<=2;
  }
  function findProduct(raw){
    var q=normalize(raw), qTokens=searchTokens(q), best=null, bestScore=0;
    allProducts.forEach(function(p){
      var score=0, fields=[p.name].concat(p.aliases||[]), hay=productSearchText(p), hayTokens=searchTokens(hay);
      fields.forEach(function(alias){
        var a=normalize(alias);
        if(!a)return;
        if(q===a) score+=20;
        else if(q.indexOf(a)!==-1) score+=a.length>8 ? 12 : 7;
        else if(a.indexOf(q)!==-1 && q.length>3) score+=5;
      });
      qTokens.forEach(function(t){
        if(hay.indexOf(t)!==-1) score+=2;
        else if(hayTokens.some(function(ht){return closeToken(t,ht);})) score+=1;
      });
      if(score>bestScore){ best=p; bestScore=score; }
    });
    return bestScore>=3 ? best : null;
  }
  function isAsking(q,words){ return words.some(function(w){ var nw=normalize(w); return Boolean(nw) && (q.indexOf(nw)!==-1 || searchTokens(q).some(function(t){return closeToken(t,nw);})); }); }
  function hasSpecificProductMention(raw){
    var q=normalize(raw);
    return allProducts.some(function(p){
      return [p.name].concat(p.aliases||[]).some(function(alias){
        var a=normalize(alias);
        return a && a.length>4 && q.indexOf(a)!==-1;
      });
    });
  }

  function answer(raw){
    var lang=getLang(), ui=UI[lang]||UI.es, k=ui.kw;
    var q=normalize(raw);
    if(!q||q.length<2) return ui.fallback;
    var p=findProduct(q);
    if(isAsking(q,k.human))    return ui.humanAns();
    if(isAsking(q,k.dates))    return dateAvailabilityAnswer(p,ui);
    if(isAsking(q,k.prices)) return (p ? p.name+"\n" : "")+consultationText();
    if(isAsking(q,k.book))     return reservationPolicy();
    if(isAsking(q,k.location)) return ui.locAnswer;
    if(isAsking(q,k.pdf))      return p&&p.pdf ? ui.pdfProduct(p) : ui.pdfBase;
    if(isAsking(q,k.excursion))return p ? productSummary(p,ui) : ui.listExc.trim()+"\n"+excursiones.map(function(x){return productBullet(x,ui);}).join("\n");
    if(isAsking(q,k.tour))     return p ? productSummary(p,ui) : ui.listTours.trim()+"\n"+tours.map(function(x){return productBullet(x,ui);}).join("\n")+"\n"+ui.listToursSuffix;
    if(isAsking(q,k.compare))  return ui.compareAnswer;
    if(isAsking(q,k.wellness)) return ui.wellnessAnswer;
    if(isAsking(q,k.agency))   return ui.agencyAnswer;
    if(p) return productSummary(p,ui);
    return ui.helpFull;
  }

  function submit(text){
    var val=(text||(input ? input.value :"")||"").trim();
    if(!val)return;
    addMessage(val,"user");
    if(input)input.value="";
    var query = normalize(val);
    var match = /carretera austral|카레테라 아우스트랄|patagonia inedita|파타고니아 인에디타/.test(query);
    if(match && !/reserv|book|cancel|pre[cç]|tarif|price|cost|contact|human|전화|예약|요금/.test(query)){
      var selected = tours.find(function(t){return t.id === (/austral|아우스트랄/.test(query) ? "carretera" : "patagonia");});
      if(selected){addMessage(programAnswer(selected,UI[getLang()]||UI.es),"bot");return;}
    }
    var reserveQuery=normalize(val), reserveUI=UI[getLang()]||UI.es;
    if(isAsking(reserveQuery,reserveUI.kw.book) || /politica|cancelacion|cambio de fecha/.test(reserveQuery)){ showReservationPolicy(); return; }
    var priceQuery = normalize(val), priceUI = UI[getLang()] || UI.es;
    if(isAsking(priceQuery, priceUI.kw.prices)){
      addMessage(consultationText(),"bot");
      return;
    }
    // Si estamos en medio del flujo guiado, el texto libre responde ese paso puntual
    var leadField = input && input.dataset.zoyiLeadField;
    if(leadField && leadDraft){
      if(leadField==="fecha"){
        leadDraft.fecha=val; leadDraft.step=LEAD_STEP.CONTACTO;
        if(input){ input.placeholder=""; delete input.dataset.zoyiLeadField; }
        window.setTimeout(showLeadContacto,160);
        return;
      }
      if(leadField==="contacto"){
        var c=parseContacto(val);
        leadDraft.nombre=c.nombre; leadDraft.telefono=c.telefono;
        if(input){ input.placeholder=""; delete input.dataset.zoyiLeadField; }
        window.setTimeout(showLeadResumen,160);
        return;
      }
    }
    window.setTimeout(function(){
      var lang=getLang(),ui=UI[lang]||UI.es,q=normalize(val),p=findProduct(q),k=ui.kw;
      if(isAsking(q,k.dates) && !hasSpecificProductMention(val)){
        if(isAsking(q,k.excursion)){ showProductChoices("dates","excursion"); return; }
        if(isAsking(q,k.tour)){ showProductChoices("dates","tour"); return; }
        showTypeChoices("dates");
        return;
      }
      if(isAsking(q,k.book)){
        if(p){ startLeadFlow(p.id); return; }
        if(isAsking(q,k.excursion)){ showProductChoices("book","excursion"); return; }
        if(isAsking(q,k.tour)){ showProductChoices("book","tour"); return; }
        showTypeChoices("book");
        return;
      }
      if(isAsking(q,k.prices)){addMessage(consultationText(),"bot");return;}
      if(!p&&isAsking(q,k.dates)){showTypeChoices("dates");return;}
      if(!p&&isAsking(q,k.excursion)){showProductChoices("details","excursion");return;}
      if(!p&&isAsking(q,k.tour)){showProductChoices("details","tour");return;}
      addMessage(answer(val),"bot");
    },160);
  }

  if(toggle) toggle.addEventListener("click",function(){
    widget.classList.toggle("open");
    toggle.setAttribute("aria-expanded",widget.classList.contains("open") ? "true" : "false");
    if(widget.classList.contains("open")&&input)input.focus();
  });
  window.abrirZoyi = function(){
    widget.classList.add("open");
    if(toggle) toggle.setAttribute("aria-expanded","true");
    if(input) input.focus();
  };
  function openZoyiFromLocalLink(){
    window.abrirZoyi();
  }
  document.addEventListener("click", function(e){
    var link = e.target.closest && e.target.closest('a[href="#abrir-zoyi"]');
    if (!link) return;
    e.preventDefault();
    openZoyiFromLocalLink();
  });
  window.addEventListener("hashchange", function(){
    if (window.location.hash === "#abrir-zoyi") window.abrirZoyi();
  });
  if(closeBtn) closeBtn.addEventListener("click",function(){ widget.classList.remove("open"); if(toggle)toggle.setAttribute("aria-expanded","false"); });
  if(form) form.addEventListener("submit",function(e){ e.preventDefault(); submit(); });
  if(chips) chips.addEventListener("click",function(e){
    var chip=e.target.closest && e.target.closest("button[data-zoyi-chip]");
    if(!chip)return;
    var kind=chip.dataset.zoyiChip;
    addMessage(chip.textContent,"user");
    window.setTimeout(function(){
      if(kind==="book"){ showReservationPolicy(); return; }
      if(kind==="dates"){ showTypeChoices("dates"); return; }
      if(kind==="prices"){ addMessage(consultationText(),"bot"); return; }
      if(kind==="excursion"){ showProductChoices("details","excursion"); return; }
      if(kind==="tour"){ showProductChoices("details","tour"); return; }
      if(kind==="location"){ addMessage((UI[getLang()]||UI.es).locAnswer,"bot"); return; }
      if(kind==="human"){ addMessage((UI[getLang()]||UI.es).humanAns(),"bot"); return; }
      submit(chip.textContent);
    },120);
  });
  if(messages) messages.addEventListener("click",function(e){
    var b=e.target.closest("button[data-zoyi-action]");
    if(!b)return;
    var action=b.dataset.zoyiAction,value=b.dataset.zoyiValue,intent=b.dataset.zoyiIntent;
    if(action==="type"){
      addMessage(b.textContent,"user");
      window.setTimeout(function(){showProductChoices(intent,value);},120);
      return;
    }
    if(action==="product"){
      addMessage(b.textContent,"user");
      if(intent==="book"){
        window.setTimeout(function(){startLeadFlow(value);},120);
        return;
      }
      window.setTimeout(function(){addMessage(selectedProductAnswer(intent,value),"bot");},120);
      return;
    }
    if(action==="lead-personas"){
      addMessage(b.textContent,"user");
      if(leadDraft){ leadDraft.personas=value; leadDraft.step=LEAD_STEP.FECHA; }
      window.setTimeout(showLeadFecha,120);
      return;
    }
    if(action==="lead-fecha-skip"){
      addMessage(b.textContent,"user");
      if(leadDraft){ leadDraft.fecha=""; leadDraft.step=LEAD_STEP.CONTACTO; }
      if(input){ input.placeholder=""; delete input.dataset.zoyiLeadField; }
      window.setTimeout(showLeadContacto,120);
      return;
    }
    if(action==="lead-confirmar"){
      addMessage(b.textContent,"user");
      window.setTimeout(confirmarLead,120);
      return;
    }
    if(action==="lead-reset"){
      addMessage(b.textContent,"user");
      window.setTimeout(resetLeadFlow,120);
      return;
    }
  });

  // Saludo inicial en el idioma activo
  var lang=getLang(), ui=UI[lang]||UI.es;
  addMessage(ui.greeting,"bot");
  var greeting = messages?.lastElementChild;
  new MutationObserver(function(){
    if (greeting?.isConnected) greeting.innerHTML = formatZoyiText((UI[getLang()] || UI.es).greeting);
  }).observe(document.documentElement, { attributes:true, attributeFilter:["lang"] });

  // -- Bubble de presentación --------------------------------------------
  var bubble     = document.getElementById('zoyiBubble');
  var bubbleMsg  = document.getElementById('zoyiBubbleMsg');
  var bubbleClose= document.getElementById('zoyiBubbleClose');
  var bubbleTimer = null;

  var bubbleTexts = {
    es: '¡Hola! Soy Zoyi, asistente de Zoyen Turismo. ¿Tenés alguna consulta?',
    en: 'Hi! I\'m Zoyi, Zoyen Turismo assistant. Got a question',
    pt: 'Olá! Sou Zoyi, assistente da Zoyen Turismo. Tem alguma dúvida',
    ko: '안녕하세요! 저는 Zoyen Turismo의 Zoyi입니다. 무엇을 도와드릴까요'
  };

  function showBubble() {
    if (!bubble) return;
    var l = getLang();
    if (bubbleMsg) bubbleMsg.textContent = bubbleTexts[l] || bubbleTexts.es;
    bubble.classList.remove('hiding');
    bubble.classList.add('visible');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, 10000);
  }

  function hideBubble() {
    if (!bubble) return;
    bubble.classList.add('hiding');
    setTimeout(function(){ bubble.classList.remove('visible','hiding'); }, 350);
    clearTimeout(bubbleTimer);
  }

  if (bubbleClose) bubbleClose.addEventListener('click', function(e){
    e.stopPropagation();
    hideBubble();
  });

  // Ocultar bubble al abrir el panel
  if (toggle) {
    var origToggleClick = toggle.onclick;
    toggle.addEventListener('click', function(){
      hideBubble();
    });
  }

  // Mostrar bubble 2s después de cargar
  if (location.hash === "#abrir-zoyi") window.abrirZoyi();
  setTimeout(function(){ if(!widget.classList.contains("open"))showBubble(); }, 2000);
})();
