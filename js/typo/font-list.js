/* ===== 폰트 목록 (이 파일만 고치면 폰트가 바뀝니다) =====
   defaults : 툴이 기본으로 쓰는 폰트. 반드시 아래 list 안에 있는 f 이름이어야 합니다.
     title  = 새 텍스트/타이포의 기본 폰트
     body   = 대사, 카드 이름, 뽑기 버튼, 보유 재화 숫자 등
     accent = 샘플 타이포의 장식 글자("PICK UP")
   list : 폰트 선택 목록. 한 덩어리에 폰트 하나.
     f = 폰트 이름(@font-face 의 font-family 와 같게), n = 목록에 보일 이름, w = 굵기 목록
     불러오는 방법은 셋 중 하나
       faces: [{ url: '폰트 파일 주소', weight: 굵기 }, ...]   ← 눈누의 @font-face 를 옮겨 적는 방식
       css: '웹폰트 CSS 주소'                                  ← @import url(...) 로 주는 폰트
       file: 'fonts/파일이름.woff2'                            ← fonts 폴더에 넣은 폰트 파일 (사이트에 올렸을 때 동작)
     (@font-face 의 font-weight: normal 은 400 으로 적습니다) */
window.GM.FontList = {
  defaults: { title: 'Ria', body: 'NexonMaplestory', accent: 'ClimateCrisisKorean' },
  list: [
    { f: 'Pretendard', n: '프리텐다드', w: [200, 600, 900], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/pretendard@1.0/Pretendard-ExtraLight.woff2', weight: 200 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/pretendard@1.0/Pretendard-SemiBold.woff2', weight: 600 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/pretendard@1.0/Pretendard-Black.woff2', weight: 900 }] },
    { f: 'NexonMaplestory', n: '메이플스토리체', w: [300, 700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_20-04@2.1/MaplestoryOTFLight.woff', weight: 300 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_20-04@2.1/MaplestoryOTFBold.woff', weight: 700 }] },
    { f: 'Ria', n: '리아체', w: [400], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2410-1@1.0/RiaSans-ExtraBold.woff2', weight: 400 }] },
    { f: 'Mona10', n: '모나10', w: [400, 700], css: 'https://cdn.jsdelivr.net/gh/MonadABXY/mona-font/web/mona.css' },
    { f: 'PyeongchangPeace', n: '평창평화체', w: [300, 700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2206-02@1.0/PyeongChangPeace-Light.woff2', weight: 300 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2206-02@1.0/PyeongChangPeace-Bold.woff2', weight: 700 }] },
    { f: 'Yangjin', n: '양진체', w: [400], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/supernovice-lab/font@0.9/yangjin.woff', weight: 400 }] },
    { f: 'EllisDigitalCoding', n: '엘리스 디지털코딩체', w: [400, 700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_220508@1.0/EliceDigitalBaeum_Regular.woff2', weight: 400 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_220508@1.0/EliceDigitalBaeum_Bold.woff2', weight: 700 }] },
    { f: 'PartialSans', n: '파셜산스', w: [400], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2307-1@1.1/PartialSansKR-Regular.woff2', weight: 400 }] },
    { f: 'RixInuaridurine', n: 'Rix이누아리두리네', w: [400], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2207-01@1.0/RixInooAriDuriR.woff2', weight: 400 }] },
    { f: 'Gunhamimalmunteuyeot', n: '군함이말문트였체', w: [400], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/Project-Noonnu/2607131613@gfcgunhamitalks/gfcgunhamitalks/GFCGunhamiTalks.woff2', weight: 400 }] },
    { f: 'SchoolSafetyStarrySky', n: '학교안심 별빛하늘', w: [300, 700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2408-5@1.0/HakgyoansimByeolbichhaneulTTF-L.woff2', weight: 300 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2408-5@1.0/HakgyoansimByeolbichhaneulTTF-B.woff2', weight: 700 }] },
    { f: 'ClimateCrisisKorean', n: '기후위기-한글', w: [700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2212@1.0/ClimateCrisisKR-2000.woff2', weight: 700 }] },
    { f: 'YFavorite', n: 'Y최애체', w: [400, 700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2410-1@1.0/YOnepickTTF-Regular.woff2', weight: 400 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2410-1@1.0/YOnepickTTF-Bold.woff2', weight: 700 }] },
    { f: 'BusanDandiMyeongjo', n: '부산단디명조', w: [700], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/Project-Noonnu/2610132210@l-2/l/부산단디명조B.woff2', weight: 700 }] },
    { f: 'A2z', n: '에이투지체', w: [200, 600, 800], faces: [
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2601-6@1.0/에이투지체-2ExtraLight.woff2', weight: 200 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2601-6@1.0/에이투지체-6SemiBold.woff2', weight: 600 },
      { url: 'https://cdn.jsdelivr.net/gh/projectnoonnu/2601-6@1.0/에이투지체-8ExtraBold.woff2', weight: 800 }] },
  ],
};
