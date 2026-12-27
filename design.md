# No Reflection: tài liệu thiết kế

> Có spoiler toàn bộ. Ứng với bản 1.6.1.
> Phần 1 gộp nguyên văn từ `STORY.md` (chỉ đổi số mục và bỏ số dòng code). Dự án không có file riêng cho nhạc, hình ảnh và lối chơi, nên phần 2, 3, 4 được viết lại từ code của game.
> Mã nguồn chưa đóng gói (`src/`, `build.mjs`) không còn ở nhánh chính. Xem lại tại commit `32ba79a`. Mọi đường dẫn `src/…` trong tài liệu này là của commit đó.

**Tóm tắt:** 02:13 sáng, bạn lái thuyền nhỏ về nhà giữa sương. Người gác đèn dạy: hai nháy là về nhà. Đêm nay có nhiều hơn một ngọn đèn nháy hai lần, chỉ một ngọn là thật, và đèn thật thì in bóng xuống nước. Cả game xoay quanh một luật đó, rồi chính luật đó lật lại người chơi: ngọn đèn không có bóng là đèn của bạn.

| | |
|---|---|
| Thể loại | Phiêu lưu, bí ẩn ngắn, 3D, một người chơi |
| Thời lượng | Một lần ngồi, khoảng 6 đến 11 phút, 2 kết thúc |
| Nền tảng | Trình duyệt có WebGL 2, máy tính và điện thoại |
| Ngôn ngữ | Chữ tiếng Anh |
| Dịp ra mắt | Jam *The Light Blinks Twice* (SETSAN tổ chức), 21 đến 24/12/2026 |

Mục lục: [1. Cốt truyện](#1-cốt-truyện) · [2. Nhạc và âm thanh](#2-nhạc-và-âm-thanh) · [3. Hình ảnh](#3-hình-ảnh) · [4. Lối chơi](#4-lối-chơi) · [5. Kỹ thuật, phát hành và ghi công](#5-kỹ-thuật-phát-hành-và-ghi-công)

## 1. Cốt truyện

> Có spoiler toàn bộ. Mức 1 (lời thoại) có trong game từ bản 1.4, mức 2 (hình ảnh cho hai kết thúc) từ bản 1.5, mức 3 (thùng cá trôi, tên khắc trên phao) từ bản 1.6.
> Giữ nguyên: twist chính (bạn là ngọn đèn không có bóng), hai kết thúc, một nút bấm, ba ngã rẽ.

### 1.1 Bản hiện tại còn mỏng ở đâu

*Viết khi game ở bản 1.3, là lý do ra đời của kịch bản mở rộng này.*

- Người chơi không có tên, không có ai chờ, nên khi lật bài chỉ thấy "à, mình là ma" mà chưa thấy mất gì.
- Người gác đèn chỉ được nhắc một lần.
- Manh mối dồn gần hết vào màn 3. Ba ngã rẽ chủ yếu là câu đố, chưa đẩy truyện.
- Đèn sai chỉ là "đèn sai". Chúng có thể là thứ đau nhất trong game.

### 1.2 Sự thật phía sau (người chơi không được nghe kể thẳng)

Mười một mùa đông trước, ở cảng **Saltmere**, **Tam** (8 tuổi) lén chèo thuyền nhỏ ra giữa sương để thắp phao xa, giống mẹ vẫn làm. Anh/chị của Tam là **Wren** (bạn) lái thuyền đi tìm. Sóng quá lớn để kéo Tam lên, nên Wren giữ thuyền giữa Tam và bãi đá, nháy đèn hai lần cho Tam chèo theo hướng về.

Tam về đến nơi. Mẹ, **Ada**, người gác đèn, gọi qua máy: "Tam vào rồi, giờ đến con. Chờ biển lặng." Wren không chờ. **02:13**, thuyền vỡ trên đá.

Từ đó, mỗi mùa đông, đúng 02:13, một ngọn đèn nháy hai lần trong luồng lạch, dưới nó không có gì. Vài người tưởng đó là đèn cảng và đi theo, trong đó có ông **Haskel**. Họ cũng không về. **Những đèn giả ở ngã rẽ chính là họ**, và cái nháy của họ là học từ bạn.

Làng đặt lệ: thấy đèn đó thì tắt đèn, đóng cửa. Chỉ có ngọn hải đăng không bao giờ tắt. Ada vẫn nháy hai lần: cho thuyền sống biết đường, và cho con mình.

| Nhân vật | Vai trò | Người chơi biết qua |
|---|---|---|
| Wren (bạn) | Người lái, đã chết, không biết mình chết | Tên trong cuộc gọi cũ, tên khắc trên phao |
| Ada | Mẹ, người gác đèn | "love" trong cuộc gọi cũ, chữ "Mum" ở màn 5 |
| Tam | Em, được cứu đêm đó, nay 19 tuổi | Cuộc gọi cũ, rồi chính là chiếc thuyền cá ở màn 5 |
| Haskel | Người đi theo đèn của bạn | Một đèn giả hỏi "bạn có phải bến không?" |

### 1.3 Xương sống: bài đồng dao của người gác đèn

Thay "một luật" bằng bài đồng dao năm câu mẹ dạy hai con. Mỗi chặng nhớ lại một câu, đúng với cơ chế của chặng đó.

| Câu | Tiếng Anh | Nghĩa | Nhớ ra ở |
|---|---|---|---|
| 1 | Two blinks, come home. | Hai nháy, về nhà. | Màn 1 |
| 2 | Look below. | Nhìn xuống chân đèn. | Ngã rẽ 1 |
| 3 | Dim your own. | Tắt đèn mình. | Ngã rẽ 2 |
| 4 | High sea, wait. | Biển động, hãy chờ. | Ngã rẽ 3 |
| 5 | Nothing under? Let it go. | Dưới đèn trống không thì buông. | Cửa cảng |

Sau ngã rẽ 3, người chơi được bảo là còn một câu nhưng không nhớ ra. Câu 5 trở lại ngay trước lựa chọn cuối. Lần đầu nghe, "let it go" là "mặc kệ đèn giả". Đúng ra mẹ nói về **đèn của chính con**.

### 1.4 Người chơi hiểu truyện qua bốn lớp

1. **Màn 1:** tôi đang về nhà.
2. **Ngã rẽ 1–3:** có thứ gì đó bắt chước tín hiệu, còn ở bến có người đang gọi tôi.
3. **Màn 5:** tiếng gọi đó đã cũ mười một năm. Tối nay họ đang trốn **tôi**.
4. **Trước cửa cảng:** những đèn giả là người đã đi theo tôi.

Quy ước để người chơi tinh ý tự nhận ra: **cuộc gọi cũ luôn bắt đầu bằng `…`**, cuộc gọi tối nay thì không.

### 1.5 Kịch bản từng màn

Ký hiệu: **[giữ]** câu đã có, **[sửa]**, **[mới]**. Câu có "Radio" hiện ở dòng radio màu hổ phách.

#### Màn 1: Hai nháy, về nhà (`stage1`)

Cảm giác: yên, quen, hơi nhớ.

| Lúc | | Lời trong game | Lần đầu nghĩ | Sự thật |
|---|---|---|---|---|
| Mở đầu | giữ | 02:13. The last mile home. | Giờ hiện tại | Giờ bạn chìm; đồng hồ không nhích |
| Mở đầu | sửa | The keeper taught you a rhyme. | Hướng dẫn | Người gác đèn là mẹ |
| Mở đầu | giữ | Two blinks means come home. | Luật chơi | Câu 1 |
| Phao 1 | mới | Fine rain. Your sleeves stay dry. | Văn tả | Mưa không chạm được bạn |
| Phao 2 | mới | A name is cut into the iron. You don't stop. | Chi tiết phụ | Phao tưởng niệm Wren. Bảng tên nằm ở mặt sau phao: ai dừng lại và vòng ra sau sẽ đọc được "WREN 02:13" |

#### Ngã rẽ 1: Nhìn xuống (`fork` 0)

Cảm giác: tò mò, rồi gợn.

| Lúc | | Lời trong game | Lần đầu nghĩ | Sự thật |
|---|---|---|---|---|
| Đang tới | mới | Radio: …Wren? Love, Tam's taken the little boat. | Bến đang nhờ mình | Băng cũ của đêm đó |
| Đèn sáng | giữ | Two lights answer. / Only one of them is real. | Câu đố | |
| Sau đó | mới | Something out here has learned your signal. | Có kẻ giả mạo | Nó học **từ bạn** |
| Chọn sai | mới | Radio: …Saltmere? Is that you, Saltmere? | Bẫy rợn người | Người lạc tưởng bạn là bến |
| Chọn đúng | giữ | This one lies on the water. It is real. | | |
| Chọn đúng | mới | Look below. That was the second line. | Học được mẹo | Mẹo này sẽ quay lại xử bạn |

#### Ngã rẽ 2: Tắt đèn mình (`fork` 1)

Cảm giác: có người cần mình.

| Lúc | | Lời trong game | Lần đầu nghĩ | Sự thật |
|---|---|---|---|---|
| Đang tới | mới | Radio: …I see your lamp, Wren. | Bến thấy mình | Mẹ thấy bạn, đêm đó |
| Đang tới | mới | Radio: …Watch Wren's light, Tam. | Tam đang lạc, mau đi cứu | Đối xứng với câu "Don't look at it" ở màn 5 |
| Trước phao | mới | A fish crate adrift. The knot on it is one you tie. | Có người ở cảng mình mất hàng | Mảnh vỡ từ thuyền của chính bạn. Thùng cá trên sàn thuyền buộc cùng dây đỏ, cùng nút |
| Tắt đèn | giữ | In the dark, the water shows more. | | |
| Ngay sau | mới | Yet the water beside you gets no darker. | Văn tả | Đèn bạn chưa bao giờ chiếu xuống nước |
| Chọn đúng | mới | Radio: …Haskel here. Are you the harbor? | Đèn giả biết nói | Ông Haskel, người đã đi theo bạn |
| Chọn đúng | mới | Dim your own. You remember that one too. | | Câu 3 |

#### Ngã rẽ 3: Biển động, hãy chờ (`fork` 2)

Cảm giác: căng, sắp về đến nơi.

| Lúc | | Lời trong game | Lần đầu nghĩ | Sự thật |
|---|---|---|---|---|
| Đang tới | mới | Radio: …Tam's in, love. Now you. | Tam an toàn, mình về thôi | Câu cuối mẹ nói với bạn |
| Đang tới | mới | Radio: …Not yet. Wait for it to lie still. | Gợi ý giải đố | Lời mẹ dặn đêm đó |
| Đèn sáng | giữ | Wait for the sea to lie still. Then look. | | Ký ức lặp lại lời mẹ |
| Sau đó | mới | You were never good at waiting. | Trêu nhẹ | Đó là lý do bạn chết |
| Chọn đúng | mới | There was a last line. You can't find it. | Câu hỏi treo | Trả lời ở cửa cảng |

#### Màn 5: Làng tắt đèn (`act3`)

Cảm giác: từ nhẹ nhõm sang lạnh người. Đây là nơi các sợi dây gặp nhau.

| Lúc | | Lời trong game | Người chơi nhận ra |
|---|---|---|---|
| Sương tan | giữ | The harbor answers. / You had not signaled yet. | Bến không trả lời mình |
| Gặp thuyền cá | giữ | A fishing boat. Its lamp lies on the water, like a road. | |
| Ngay sau | mới | Radio: Tam, you're closest. Lamp out. Stay put. | Tam ở ngay đây, và đã lớn |
| Thuyền tắt đèn | giữ | It puts its lamp out as you come near. | Tam đang trốn |
| Ngay sau | mới | Radio: Mum. It's right beside me. | Người gác đèn là mẹ của Tam, và của mình |
| Ngay sau | mới | Radio: Don't look at it. Watch my light. | "It" là ai? |
| Gần bến | giữ | Radio: There is a light in the channel. / It blinks twice, like ours. | |
| Ngay sau | mới | Radio: Same light. Eleventh winter. | Mười một năm đã trôi qua |
| Cửa sổ tắt | giữ | One by one, the windows go dark. | |
| Lật bài | giữ | Radio: Look at the water under it. | |
| Lật bài | giữ | The buoy has a light below it. So do the stars. | |
| Lật bài | giữ | Under your lamp there is only water. | |
| Lật bài | mới | All night you looked under every light but one. | Tự trách: mình đã có đủ dữ kiện |
| Lật bài | sửa | No one is calling you. They are talking about you. | |

**Cú đánh thứ hai** (đoạn chạy thuyền từ đó đến cửa cảng, hiện đang trống):

| | Lời trong game | Ý nghĩa |
|---|---|---|
| mới | This time you read the name on the buoy. Wren. | Trả lại manh mối ở màn 1. Máy quay rời thuyền đến sát bảng tên "WREN 02:13", ngọn hải đăng ở phía sau |
| mới | Radio: Don't follow it, Tam. Haskel did. | Đèn từng hỏi "bạn có phải bến không" |
| mới | Haskel asked if you were the harbor. | Nối thẳng cho người chơi |
| mới | They learned that blink from you. | Đèn giả là nạn nhân của bạn. Câu khép của màn |

#### Cửa cảng: lựa chọn (`mouth`)

Hai kéo co đều đến từ mẹ: **tình thương** (mở cửa) và **lời dạy** (buông đi).

| | Lời trong game |
|---|---|
| giữ | The lighthouse blinks twice. |
| giữ | To them it means come home. / To you it means stay away. |
| mới | Radio: It's Mum, Wren. Blink twice and I'll open. |
| mới | The last line comes back. Nothing under? Let it go. |
| mới | You thought she meant the other lights. |
| giữ | Gợi ý: bấm hai lần để xin vào, giữ để tắt đèn. |

### 1.6 Hai kết thúc

#### A. Two blinks: "You came home." (mẹ chọn con)

| | Lời hoặc hình | Ghi chú |
|---|---|---|
| sửa | Radio: Come home, Wren. | |
| giữ | A window lights. Then another. / Someone rings a bell for you. | |
| giữ | They are so glad. They wave, and call your name. | |
| mới | Tam's lamp comes back. Nothing lies under it. | Thuyền Tam theo bạn vào bến, đậu cạnh bạn, đèn sáng mà mặt nước tối |
| mới | Your mother does not wave. She looks at the water. | Bà biết cái giá và vẫn mở cửa |
| sửa | No one else looks down. | Câu khép |

#### B. Lamp out: "They came home." (con giữ lời mẹ dạy)

| | Lời hoặc hình | Ghi chú |
|---|---|---|
| giữ | Your lamp goes out. / A boat comes by, going home. | |
| mới | That night, your light brought Tam home. | |
| mới | Tonight, your dark does. | Hành động cứu em lặp lại, đảo ngược |
| giữ | Behind you, the light blinks twice. | |
| mới | Far out, other lights lie down on the water. | Năm ngọn đèn, mỗi ngọn là một đèn giả ở ba ngã rẽ: in bóng xuống nước, nháy hai lần lần cuối, rồi tắt lần lượt |
| mới | Radio: Goodnight, Wren. | Đồng hồ sang 02:14 |
| giữ | And on the black water, for the first time, / there is a boat under yours. | Câu khép |

### 1.7 Manh mối đã có sẵn trong game, nên giữ kỹ

- Đèn của bạn có `reflect: 0` (`src/boat.js`) và thuyền bị loại khỏi ảnh phản chiếu (`src/main.js`). Câu trả lời nằm trước mắt người chơi từ giây đầu.
- Đèn thật có nốt đáp trầm từ dưới nước, tín hiệu của bạn thì không (`src/main.js`).
- Đồng hồ đứng ở 02:13 cho đến kết B.
- Bến chớp đèn trước khi bạn phát tín hiệu, và thuyền cá tắt đèn khi bạn đến gần.

Không câu mới nào được nói đến bóng của **thuyền bạn** trước màn 5. Mỗi manh mối phải có một cách hiểu vô hại ở lần đầu.

### 1.8 Triển khai theo mức ưu tiên

| Mức | Việc | Đụng tới |
|---|---|---|
| 1. Chỉ chữ (đã làm) | Toàn bộ câu [mới] và [sửa], chỉnh thời gian chờ để không đè nhau | `src/main.js` |
| 2. Nhỏ, đáng làm (đã làm) | Kết A: đưa thuyền Tam ra sau bạn, đèn sáng lại với `reflect = 0`. Kết B: vài đèn xa in bóng rồi tắt lần lượt. Cuộc gọi cũ có màu chữ bạc phai, khác màu hổ phách của tối nay | `src/main.js`, `src/style.css` |
| 3. Nếu còn giờ (đã làm) | Thùng cá trôi ở ngã rẽ 2, tên khắc thật trên phao. Ngã rẽ 2 dài thêm 40 m để có chỗ cho đoạn này | `src/world.js`, `src/props.js` |

Nhịp kể: khi thuyền sắp chạy vượt lời kể, máy tự nhẹ bớt (`G.gate` trong `src/main.js`), không bao giờ dừng hẳn. Đo bằng bot chạy hết ga: 4,7 phút (bản 1.3) lên khoảng 7 phút (bản 1.6). Lái chậm và hay dừng: khoảng 11 phút.

### 1.9 Các câu có trong game mà bảng trên chưa ghi

Bổ sung từ code, để phần kịch bản khớp với bản 1.6.1.

| Chỗ | Lời trong game |
|---|---|
| Màn 1, sau mỗi lần phát tín hiệu ở phao | It answers. A buoy lights up ahead. / The next one lights. Follow it. / One more. The harbor is close. |
| Ngã rẽ 1 | The lighthouse is gone. Fog took it. / The same blink. The same two notes. |
| Ngã rẽ 1, chọn đúng | The other light never touched the sea. |
| Ngã rẽ 2 | Another buoy. The fog is thicker here. / Three lights, far off in the fog. / Your own lamp is too bright to see past. |
| Ngã rẽ 2, chọn đúng | It lies on the water. It is real. / You have learned to look down. |
| Ngã rẽ 3 | The wind turns. The sea gets up. / Rough water. It breaks every light to pieces. |
| Ngã rẽ 3, chọn đúng | Real. Its light lies long on the water. / The harbor is just ahead. |
| Chọn sai lần đầu, rồi các lần sau | There was nothing under that light. / Nothing under this one either. |
| Quay lại phao sau khi chọn sai | The lights are back. Look again. |
| Màn 5 | The fog lets go of the water. / Radio: Harbor to all boats. |
| Màn 5, khi người chơi phát tín hiệu | No answer. |
| Kết B | The dark is not as dark as you thought. |

## 2. Nhạc và âm thanh

### 2.1 Nguyên tắc

- **Khẽ, tối, gần.** Không tiếng nào được giật mình. Một bộ nén nhẹ và một trần mềm đứng sau tất cả.
- **Gần như không có nhạc.** Thứ duy nhất là nhạc là tiếng miết chuông xoay, nằm dưới mọi âm thanh khác.
- **Làm cho tai nghe.** Tiếng nước, gỗ, dây, mưa, cần gạt đèn được đặt quanh đầu người nghe (HRTF), mỗi tai một khác.
- **Không có file âm thanh.** 30 loại âm, 98 mẫu, được tính bằng code trong lúc màn hình đầu tiên đang hiện.
- Mọi tín hiệu bằng tiếng đều có bản nhìn thấy được trên màn hình.

### 2.2 Tín hiệu hai nháy: luật của game bằng âm thanh

| | Cao độ | Nghe thấy |
|---|---|---|
| Nháy 1 | D5 (587 Hz) | Mọi ngọn đèn |
| Nháy 2 | A4 (440 Hz), sau 0,95 giây | Mọi ngọn đèn |
| Nốt đáp từ dưới nước | Thấp hơn một và hai quãng tám, trễ một chút, rung nhẹ, vọng từ phía dưới | **Chỉ đèn có bóng** |

- Nghe kỹ thì đoán được đèn thật ngay cả khi không nhìn nước.
- Đèn của bạn không bao giờ có nốt đáp. Đây là manh mối có từ cú bấm đầu tiên.
- Ở kết B, sau khi đèn tắt hẳn, nước lần đầu đáp lại cho bạn cả hai nốt. Cùng lúc đó thuyền bạn có bóng.

### 2.3 Lớp nhạc nền

Bốn hợp âm, mỗi hợp âm bốn nốt, tiếng bát được miết liên tục. Hai tai lệch nhau một phần nhỏ của hertz nên tiếng tự dập dềnh. Cứ 9 đến 20 giây có một tiếng bát gõ, lấy nốt từ hợp âm đang vang.

| Tên | Nốt | Dùng ở | Cảm giác |
|---|---|---|---|
| `night` | D2 A2 D3 F3 (rê thứ) | Màn 1 và ba ngã rẽ, to dần qua từng ngã rẽ | Yên, hơi lo |
| `still` | B♭1 B♭2 D3 A3 (si giáng trưởng bảy) | Màn 5, biển lặng | Mở ra, lạnh |
| `none` | im lặng | Ngay trước lựa chọn cuối | Chỉ còn biển |
| `home` | D2 D3 F♯3 C♯4 (rê trưởng bảy) | Kết A | Ấm, nhưng không yên hẳn |
| `away` | C2 C3 G3 B3 (đô trưởng bảy) | Kết B | Rộng, nhẹ nhõm |

### 2.4 Âm thanh môi trường

| Nhóm | Gồm | Đổi theo |
|---|---|---|
| Biển và trời | Sóng lừng, sóng con, gió, mưa phùn, sóng vỗ đá | Độ động của biển, gió, sương tan ở màn 5 |
| Thuyền bạn | Máy một xi-lanh nghe từng nhịp nổ, nước chảy dọc mạn, gỗ kẽo kẹt, dây căng, xích đèn, cờ đuôi nheo | Tốc độ, độ lắc, bánh lái, độ đung đưa của đèn |
| Đèn | Cần gạt đồng bấm xuống và nhả ra, tim đèn tắt, lửa bén lại, tiếng cháy khe khẽ | Nút tín hiệu |
| Phao | Chuông đồng, chỉ kêu khi quả lắc thật sự chạm vào chuông | Sóng, và cú va của thuyền |
| Bến | Thuyền neo cọ vào cầu cảng, cửa chớp đóng lần lượt, chuông lớn ở kết A | Vị trí, cốt truyện |
| Người khác | Máy thuyền của Tam, trầm hơn máy bạn | Khoảng cách và hướng |

- Nước được dựng từ từng bọt khí một, mỗi bọt có kích thước và cao độ riêng. Gỗ và dây là bề mặt dính rồi trượt.
- Càng xa thì tiếng càng mờ phần cao và càng hoà vào sương. Sương có ba tiếng vọng rất xa.
- Khi có một tiếng nhỏ ở gần, phần còn lại lùi xuống một chút, như tai đang ghé lại nghe.

### 2.5 Âm thanh kể chuyện

- **Bộ đàm:** một tiếng tách mở máy, tiếng xì nhỏ suốt câu nói, rồi tiếng tách đóng máy. Không có lồng tiếng.
- **Chọn sai:** cả thế giới đục đi như bị nhấn xuống nước, cùng lúc màn hình tối lại.
- **Ngã rẽ 3:** biển lặng thì chuông phao cũng thưa đi. Nghe chuông là biết lúc nên nhìn.
- **Tạm dừng:** biển vẫn chạy, nhưng như nghe qua cánh cửa đóng.

## 3. Hình ảnh

### 3.1 Ý tưởng chính

Đêm, sương, nước đen và ánh đèn dầu. Mọi thứ phục vụ một câu hỏi: **dưới ngọn đèn này có gì?** Mặt nước là nơi chứa câu trả lời, nên nó luôn phải đọc được. Bản phản chiếu dùng độ gợn nhẹ hơn sóng thật để bóng không vỡ khi biển lặng.

### 3.2 Bảng màu

| Vai trò | Màu | Ghi chú |
|---|---|---|
| Đèn, lửa, điều người chơi bấm được | Hổ phách `#ff9c3a` trong cảnh, `#ffb765` trên chữ | Màu ấm chính |
| Sương | `#213842`, sang `#1a323d` ở màn 5 | |
| Đỉnh trời | `#0b1820`, sang `#060f17` ở màn 5 | |
| Nước sâu | `#040c11` | |
| Nền giao diện | `#050d12` | |
| Chữ | `#a9bcc0`, lời kể sáng hơn `#d3dfe0` | |
| Cuộc gọi cũ | Bạc phai `#d6cfc2` | Cuộc gọi tối nay màu hổ phách |
| Dây buộc thùng cá, phao | Đỏ sậm | Dây đỏ là dấu nhận ra đồ của chính bạn |

### 3.3 Luật phản chiếu trong hình

| Vật | Có bóng? |
|---|---|
| Hải đăng, phao, đèn thật, thuyền Tam, đèn bến, sao | Có |
| Đèn giả ở ngã rẽ, kể cả cái tháp dưới đèn | Không |
| Đèn và thuyền của bạn | Không, cho đến cuối kết B |
| Bến ở kết A | Mất dần: từng ngọn đèn bến, hải đăng, rồi cả mặt nước không còn soi gì |
| Chữ trong menu | Có, chữ nào cũng nằm trên nước |
| Tên game ở màn hình đầu | **Không** |

Đèn giả bị lộ thì tắt lửa trước, rồi cả tháp tan ra từng hạt và biến mất.

### 3.4 Từng chặng

| Chặng | Sương | Biển | Điểm nhìn |
|---|---|---|---|
| Màn 1 | Vừa | Gợn nhẹ | Hải đăng ở xa, ba phao sáng dần, mưa phùn chỉ thấy trong ánh đèn |
| Ngã rẽ 1 | Vừa | Khá lặng | Hai đèn giống hệt nhau |
| Ngã rẽ 2 | Dày nhất | Khá lặng | Đèn mình làm sáng sương trước mặt nên không thấy bóng nước. Tắt đèn thì mắt quen dần với bóng tối |
| Ngã rẽ 3 | Vừa | Động 7,5 giây, lặng 9,5 giây, lặp lại | Sóng xé vụn mọi bóng đèn, lặng mới đọc được |
| Màn 5 | Tan hẳn | Phẳng như gương | Sao hiện ra cả trên trời lẫn dưới nước, bến có đủ cửa sổ sáng rồi tắt lần lượt |
| Kết A | Trong | Phẳng | Cửa sổ sáng lại, dân làng ra vẫy, bóng nước mất dần |
| Kết B | Trong | Phẳng | Năm đèn xa nằm xuống mặt nước, rồi thuyền bạn có bóng |

### 3.5 Máy quay

- Bám sau thuyền, trễ một nhịp khi rẽ, nghiêng nhẹ theo khúc cua, góc nhìn mở ra khi chạy nhanh.
- Lúc lật bài, máy hạ sát mặt nước bên mạn thuyền để thấy dưới đèn bạn không có gì.
- Đọc tên trên phao: máy rời thuyền, bay vòng lên rồi đến sát bảng tên "WREN 02:13".
- Mỗi kết thúc có góc riêng: kết A lùi cao dần để thấy cả bến, kết B nhìn ra biển rồi hạ xuống ngang mặt nước.

### 3.6 Mô hình

Tất cả dựng bằng code, không có file mô hình hay ảnh.

- **Thuyền bạn:** thuyền gỗ ghép ván, buồng lái nhỏ, đèn bão treo ở cần bên mạn phải, cờ đuôi nheo đỏ sậm, thùng cá buộc dây đỏ trên sàn.
- **Thuyền Tam:** cùng kiểu, khác màu, nhiều thùng cá hơn.
- **Đèn ngã rẽ:** tháp gỗ ba chân có thang, nhà đèn sáu mặt kính, mái đồng. Đèn thật và đèn giả dùng chung một mô hình.
- **Phao chuông:** thân sắt đỏ gỉ, bám rong, có chuông và đèn. Hai phao mang bảng tên của Wren: phao thứ hai ở màn 1 (mặt sau) và phao cuối trước cửa cảng.
- **Bến Saltmere:** đê chắn sóng một cửa, hải đăng, cầu cảng, ba tầng nhà, thuyền neo, đồi thông, 15 người dân ra đón ở kết A.
- **Đá:** tám dáng đá, cắt bằng các mặt phẳng ngẫu nhiên rồi bào mòn.

### 3.7 Chữ và giao diện

| Font | Dùng cho |
|---|---|
| Forum | Tên game, menu, các màn hình ngoài truyện |
| Libre Caslon Text, nghiêng | Lời kể trên biển, và bảng tên trên phao |
| Cutive Mono | Bộ đàm, đồng hồ, tín hiệu |

- Trên màn hình chỉ có: đồng hồ 02:13 ở góc trái trên, nút Pause ở góc phải trên, hai dòng chấm *Received* và *Sent* ở góc trái dưới (trên điện thoại thì nằm dưới đồng hồ), lời thoại ở giữa phía dưới.
- Đồng hồ không nhích suốt game, chỉ sang 02:14 ở kết B.

### 3.8 Ánh sáng nháy và an toàn

- Mỗi nháy sáng lên và tắt êm, cách nhau 0,95 giây. Không có đèn chớp nhanh.
- **Reduced effects:** đèn giữ sáng đều, mỗi nháy thay bằng một vòng tròn mềm lan ra. Máy quay không rung, không nghiêng, bớt hạt nhiễu. Tự bật nếu hệ điều hành đang bật giảm chuyển động.

## 4. Lối chơi

### 4.1 Vòng chơi

1. Lái đến phao, phao là điểm lưu.
2. Bấm hai lần để phát tín hiệu. Nhiều đèn cùng đáp lại.
3. Nhìn mặt nước dưới từng đèn. **Đèn thật có bóng, đèn giả thì không.**
4. Lái đến ngọn đèn mình tin. Đến gần là đã chọn, không cần bấm gì.
5. Đúng thì đi tiếp. Sai thì màn hình tối lại vài giây và về phao gần nhất.

Không có thua, không có kẹt, không có thao tác canh giờ.

### 4.2 Điều khiển

| | Bàn phím và chuột | Cảm ứng |
|---|---|---|
| Lái | W A S D hoặc phím mũi tên | Kéo ngón trái |
| Nháy đèn | Space, Enter hoặc chuột trái | Chạm nút đèn |
| Hai nháy | Bấm hai lần trong 1,5 giây | Chạm hai lần |
| Tắt đèn | Giữ | Giữ |
| Tạm dừng | Esc hoặc P | Nút Pause |

Một nút duy nhất ngoài lái thuyền. Nút đó dạy ở màn 1, dùng để giải đố ở ngã rẽ 2, và là câu trả lời ở lựa chọn cuối.

### 4.3 Các chặng

Đường đi dài khoảng 1,4 km, tốc độ tối đa 7 m/s.

| Chặng | Số đèn | Dạy gì | Cách giải |
|---|---|---|---|
| Màn 1 | 3 phao | Lái, hai nháy | Phát tín hiệu ở từng phao để phao sau sáng lên |
| Ngã rẽ 1 | 2 | Nhìn xuống nước | Chọn đèn có bóng |
| Ngã rẽ 2 | 3 | Tắt đèn mình | Giữ nút cho đèn tắt, bóng của đèn thật mới hiện ra |
| Ngã rẽ 3 | 3 | Chờ | Đợi biển lặng rồi mới nhìn |
| Màn 5 | Không có đố | Lật bài | Đến gần, nhìn nước dưới đèn mình |
| Cửa cảng | 2 lựa chọn | | Hai nháy, hoặc giữ để tắt đèn |

### 4.4 Trợ giúp khi chọn sai

| Lần sai ở cùng một ngã rẽ | Game làm gì |
|---|---|
| 1 | Nhắc "Look below the lights." (ngã rẽ 2 thì nhắc lại cách tắt đèn) |
| 2 trở lên | Nói thẳng "Look at the water below each light. A real light lies on it." và làm bóng nước sáng hơn 1,7 lần |

Vị trí đèn thật được bốc lại sau mỗi lần sai, nên không thể chọn bằng cách loại trừ.

### 4.5 Thuyền và biển

- Thuyền có trọng lượng: tăng tốc từ từ, trượt nhẹ khi rẽ gấp, chòng chành theo sóng, chồm lên rồi đập mũi xuống khi biển động.
- Va đá thì khựng, rung và nước bắn lên, nhưng không hỏng thuyền. Va phao thì phao lắc và chuông kêu. Thùng cá trôi thì đẩy được.
- Dòng nước kéo thuyền về luồng khi đi quá xa. Không có tường vô hình, không lạc được.
- **Nhịp kể:** khi thuyền sắp chạy vượt lời kể, máy tự nhẹ bớt, không bao giờ dừng hẳn.
- Ở màn 5 và hai kết thúc có đoạn thuyền tự chạy để máy quay kể chuyện.

### 4.6 Lựa chọn cuối

| Người chơi làm | Kết thúc |
|---|---|
| Bấm hai lần | **A. Two blinks: "You came home."** Mẹ mở cửa. Cả bến chào đón, rồi cả bến mất bóng như bạn |
| Giữ nút hơn 2 giây | **B. Lamp out: "They came home."** Đèn bạn tắt, Tam về được nhà, và mặt nước lần đầu cho bạn một cái bóng |

- Không kết nào là thua. Không bấm thì game chờ, không có đồng hồ đếm ngược.
- Màn hình kết có nút về phao cuối để xem kết còn lại, và nút chơi lại từ đầu.

### 4.7 Menu và tuỳ chọn

- Màn hình đầu báo trước về ánh sáng nháy và nội dung buồn, kèm Reduced effects và âm lượng.
- Tạm dừng: tiếp tục, về phao gần nhất, chơi lại từ đầu, hai tuỳ chọn trên, bảng phím.
- Tự tạm dừng khi chuyển cửa sổ.
- Chỉ lưu tuỳ chọn. Tiến trình không được lưu khi đóng trang, vì game chơi gọn trong một lần.

## 5. Kỹ thuật, phát hành và ghi công

### 5.1 Kỹ thuật

- Một file `index.html` khoảng 0,9 MB, gồm sẵn three.js và font, không tải thêm gì từ mạng.
- WebGL 2 qua three.js. Hình, mô hình và tiếng đều tạo bằng code.
- **Biển:** tám lớp sóng Gerstner cho sóng lớn, cộng một vùng nước 64 x 64 m quanh thuyền được mô phỏng thật để có sóng mũi thuyền và vòng sóng quanh phao. Mỗi ngọn đèn có vệt sáng riêng trên nước.
- **Vật lý:** thuyền nổi trên 15 cột nước, đèn bão là con lắc hai khớp, cờ là vải mô phỏng, chuông phao có quả lắc riêng.
- **Hậu kỳ:** sương trôi được đèn chiếu sáng, quầng sáng, mắt quen dần với bóng tối, hạt nhiễu nhẹ.
- Tự hạ độ phân giải và hiệu ứng theo sáu mức khi máy chậm.

### 5.2 Trang itch.io

| Mục | Nội dung |
|---|---|
| Mô tả ngắn | Two blinks means come home. But more than one light is blinking. |
| Loại | HTML, chơi trên trình duyệt, khung 1280 x 720, có nút toàn màn hình |
| Giá | Miễn phí |
| Thể loại, thẻ | Adventure; atmospheric, short, mystery, sea, 3d, singleplayer, multiple-endings, narrative, asmr |
| Cảnh báo | Đèn nháy chậm. Mất mát, gia đình, chết đuối, lạc trên biển, bị từ chối. Không bạo lực, không hù doạ |
| Khai báo AI | Có, phần code |

### 5.3 Ghi công

- Ý tưởng, cốt truyện, luật chơi và chỉ đạo: luongcongduy97.
- Code viết bằng AI tạo sinh Claude (Anthropic), theo thiết kế của tác giả.
- Cách dựng âm thanh và mô hình bằng code kế thừa ý tưởng từ dự án trước của tác giả, "Aquarium Simulator". Không dùng lại nội dung nào của dự án đó.
- Phương pháp tham khảo: sóng Gerstner (Finch, GPU Gems), sóng tương tác (Tessendorf), ánh sáng mặt biển (Bruneton, Neyret, Holzschuch; Olano, Baker), quầng sáng (Jimenez), tiếng bọt nước (Minnaert; van den Doel), tiếng gỗ kẽo kẹt (Farnell), âm thanh hai tai (Woodworth; Brown, Duda).

| Thành phần | Giấy phép | Bản quyền |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) 0.188.0 | MIT | © 2010-2026 three.js authors |
| [Forum](https://fonts.google.com/specimen/Forum) | SIL OFL 1.1 | © 2011 Denis Masharov |
| [Libre Caslon Text](https://github.com/impallari/Libre-Caslon-Text) | SIL OFL 1.1 | © 2012 The Libre Caslon Text Project Authors |
| [Cutive Mono](https://github.com/googlefonts/cutivemono) | SIL OFL 1.1 | © 2012 The Cutive Project Authors |
