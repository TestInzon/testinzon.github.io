/* folk-harvest.js · who works and strolls in Harvest, and what they say. How such a file is written: folk-village.js */
(function(root){
"use strict";
var L = root.TPFolkPlaces = root.TPFolkPlaces || {};
L.harvest = [
  { id: "barley", name: ["Barley", "보리"], body: "possum", wear: "farmer-wear", coat: [1.10, .86, .62], size: 1.05, pace: .9,
    home: [-197, 281.6], into: [-203.5, 276.5], spots: [{ at: [-186.4, 284], see: [-181.5, 289] }, { at: [-178.4, 232], see: [-171, 232] }, { at: [-177.6, 212], see: [-183, 212] }, { sit: [-153.8, 310.5] }, { at: [-176, 324.6], see: [-179, 331] }],
    hello: [["G’day, {name}! Mind the furrows.", "{name} 님, 어서 오세요! 밭고랑 조심하세요."], ["Ah, {name}! Just in time for a break.", "아, {name} 님! 마침 쉬려던 참이에요."]],
    after: [["You know this field as well as I do now. Come and see it grow.", "이제 저만큼 이 들판을 잘 아시네요. 자라는 것도 보러 오세요."]],
    tips: [
      { id: "sow", done: "find:sow", say: ["An empty bed is waiting for a verse. Learn it there, and up comes the first green.", "빈 밭은 말씀을 기다려요. 거기서 한 구절을 외우면 첫 싹이 올라와요."] },
      { id: "glow", done: "find:sow", say: ["A bed with a soft light is ready to be said again today. Right words are the best rain.", "은은하게 빛나는 밭은 오늘 다시 외울 차례예요. 맞는 말씀이 제일 좋은 비랍니다."] },
      { id: "lean", done: "", say: ["Got one wrong? The bed just leans a little. Nothing ever dies here, however long you’re away.", "틀렸나요? 이삭이 조금 기울 뿐이에요. 오래 안 와도 여기서는 아무것도 시들지 않아요."] }
    ] }
];
if (typeof module !== "undefined" && module.exports) module.exports = L;
})(typeof window !== "undefined" ? window : globalThis);
