import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./PrivacyPolicy.css";

const policyHash = "#chinh-sach-bao-mat";

function openPrivacyPolicy(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (window.location.hash !== policyHash)
    window.history.pushState({ policyDialog: true }, "", policyHash);
  window.dispatchEvent(new Event("open-privacy-policy"));
}

export function PrivacyPolicyLink() {
  return (
    <a
      href={policyHash}
      onClick={openPrivacyPolicy}
      aria-haspopup="dialog"
      aria-label="Đọc chính sách bảo mật"
    >
      Chính sách bảo mật
    </a>
  );
}

export function PrivacyPolicy() {
  const [open, setOpen] = useState(
    () => typeof window !== "undefined" && window.location.hash === policyHash,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const update = () => setOpen(window.location.hash === policyHash);
    window.addEventListener("hashchange", update);
    window.addEventListener("open-privacy-policy", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("open-privacy-policy", update);
    };
  }, []);
  // Establish the native modal/focus state before the browser can process the
  // next keyboard event (notably Escape immediately after opening the link).
  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const previousFocus = document.activeElement;
    const triggerElement = trigger.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (previousFocus instanceof HTMLElement && previousFocus !== document.body)
        previousFocus.focus();
      else triggerElement?.focus();
    };
  }, [open]);
  function close() {
    if (window.location.hash === policyHash && window.history.state?.policyDialog) {
      window.history.back();
      return;
    }
    if (window.location.hash === policyHash)
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setOpen(false);
  }
  return (
    <>
      <footer className="site-footer">
        <span>Cipher Workbench</span>
        <a ref={trigger} href={policyHash} aria-haspopup="dialog" onClick={openPrivacyPolicy}>
          Chính sách bảo mật
        </a>
      </footer>
      {open && (
        <dialog
          ref={dialog}
          className="privacy-dialog"
          aria-labelledby="privacy-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < bounds.left ||
              event.clientX > bounds.right ||
              event.clientY < bounds.top ||
              event.clientY > bounds.bottom
            )
              close();
          }}
        >
          <header className="privacy-dialog__header">
            <h2 id="privacy-title">Chính sách bảo mật</h2>
            <button type="button" className="button button--secondary" onClick={close} autoFocus>
              Đóng
            </button>
          </header>
          <article
            className="privacy-dialog__content"
            tabIndex={0}
            aria-label="Nội dung chính sách"
          >
            <p className="privacy-dialog__version">
              <strong>Phiên bản:</strong> 0.4 · <strong>Cập nhật:</strong> 17/12/2026 ·{" "}
              <strong>Ngày hiệu lực:</strong> 17/12/2026.
            </p>
            <h3>1. Người vận hành và phạm vi</h3>
            <p>
              Cipher Workbench là công cụ thực hành mã hóa, giải mã, chữ ký RSA và trao đổi khóa
              Diffie–Hellman.
            </p>
            <ul>
              <li>
                <strong>Cá nhân vận hành:</strong> Trần Quang Anh.
              </li>
              <li>
                <strong>Email tiếp nhận yêu cầu về dữ liệu và phản ánh sự cố:</strong>{" "}
                <a href="mailto:quanhh0712@gmail.com">quanhh0712@gmail.com</a>.
              </li>
            </ul>
            <p>
              Bạn không cần tạo tài khoản hoặc cung cấp họ tên, email, số điện thoại để sử dụng các
              công cụ. Khi chủ động liên hệ qua email, thông tin trong thư được xử lý như mô tả dưới
              đây.
            </p>
            <h3>2. Dữ liệu được xử lý và mục đích</h3>
            <div
              className="privacy-dialog__table"
              role="region"
              tabIndex={0}
              aria-label="Nhóm dữ liệu"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Nhóm dữ liệu</th>
                    <th scope="col">Mục đích xử lý</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Văn bản, số đầu vào, thuật toán, thao tác và tham số</td>
                    <td>Thực hiện phép toán trên máy chủ và trả kết quả</td>
                  </tr>
                  <tr>
                    <td>Nội dung, tên file và tham số đi kèm</td>
                    <td>Xử lý file, hiển thị xem trước và trả file kết quả</td>
                  </tr>
                  <tr>
                    <td>
                      Khóa công khai, khóa bí mật hoặc khóa riêng, chữ ký và mật khẩu mở khóa RSA
                      nếu bạn cung cấp
                    </td>
                    <td>
                      Thực hiện phép toán hoặc đọc khóa được bảo vệ bằng mật khẩu trên máy chủ
                    </td>
                  </tr>
                  <tr>
                    <td>
                      Thời điểm, thuật toán, thao tác, loại đầu vào, độ dài hoặc kích thước, trạng
                      thái và thời gian xử lý
                    </td>
                    <td>Hiển thị lịch sử thao tác trên trình duyệt</td>
                  </tr>
                  <tr>
                    <td>
                      Số đầu vào, khóa công khai, chữ ký và giá trị khôi phục của chữ ký RSA số
                      nguyên khi có
                    </td>
                    <td>Xem chi tiết và dùng lại dữ liệu xác minh từ lịch sử trình duyệt</td>
                  </tr>
                  <tr>
                    <td>Lựa chọn giao diện sáng/tối</td>
                    <td>Ghi nhớ giao diện trên thiết bị</td>
                  </tr>
                  <tr>
                    <td>
                      Loại lỗi, phương thức và đường dẫn yêu cầu, thời điểm, vị trí mã gặp lỗi; URL
                      có thể gồm chuỗi truy vấn
                    </td>
                    <td>Theo dõi, chẩn đoán lỗi và hoạt động kỹ thuật của dịch vụ</td>
                  </tr>
                  <tr>
                    <td>
                      Email người gửi, tên hiển thị nếu có, nội dung và tệp đính kèm trong thư liên
                      hệ
                    </td>
                    <td>Tiếp nhận, xác minh phù hợp, trả lời yêu cầu và xử lý phản ánh</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <strong>Các phép toán không chạy hoàn toàn trên thiết bị của bạn.</strong> Dữ liệu cần
              cho yêu cầu được gửi qua HTTPS tới máy chủ. Việc lịch sử không lưu khóa bí mật không
              có nghĩa khóa chưa được gửi tới máy chủ.
            </p>
            <p>
              Chỉ sử dụng dữ liệu giả lập và khóa thử nghiệm. Không nhập khóa đang dùng thực tế, mật
              khẩu tài khoản, giấy tờ định danh, thông tin sức khỏe, tài chính hoặc dữ liệu riêng
              tư. Không đưa khóa, mật khẩu hay nội dung riêng tư vào URL. Chỉ cung cấp dữ liệu của
              người khác khi có quyền hợp pháp.
            </p>
            <h3>3. Lịch sử và dữ liệu trên thiết bị</h3>
            <p>
              Lịch sử được ghi <strong>tự động</strong> trong bộ nhớ localStorage của trình duyệt,
              không đồng bộ giữa các thiết bị. Ứng dụng hiện{" "}
              <strong>không có công tắc tắt lịch sử</strong>.
            </p>
            <div
              className="privacy-dialog__table privacy-dialog__table--storage"
              role="region"
              tabIndex={0}
              aria-label="Dữ liệu"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Dữ liệu</th>
                    <th scope="col">Thời gian lưu và cách xóa</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Lịch sử thao tác</td>
                    <td>
                      Hết hạn sau <strong>1 giờ từ khi tạo</strong>, được dọn khi ứng dụng đọc lại
                      lịch sử; giới hạn <strong>100 bản ghi và 256.000 byte</strong>. Bản cũ có thể
                      bị loại sớm hơn khi vượt giới hạn.
                    </td>
                  </tr>
                  <tr>
                    <td>Lựa chọn sáng/tối</td>
                    <td>
                      Không tự hết hạn; xóa bằng chức năng xóa dữ liệu website trong cài đặt trình
                      duyệt.
                    </td>
                  </tr>
                  <tr>
                    <td>File kết quả đã tải xuống</td>
                    <td>Bạn tự quản lý và xóa trên thiết bị hoặc trong thư mục tải xuống.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Lịch sử không lưu khóa bí mật, mật khẩu mở khóa hoặc nội dung file tải lên. Chế độ chữ
              ký RSA số nguyên có các trường bổ sung nêu tại mục 2.
            </p>
            <p>
              Bạn có thể xóa toàn bộ tại <strong>Lịch sử thao tác</strong>. Chức năng xóa riêng hiện
              có trong chi tiết chữ ký được hỗ trợ, không có cho mọi loại bản ghi. Bạn cũng có thể
              xóa dữ liệu website trong cài đặt trình duyệt. Xóa lịch sử không xóa lựa chọn sáng/tối
              hoặc log máy chủ.
            </p>
            <p>
              Nếu trang đóng hoặc trình duyệt ngừng hoạt động, dữ liệu hết hạn có thể còn trên thiết
              bị đến lần ứng dụng đọc và dọn tiếp theo. Người dùng chung hồ sơ trình duyệt có thể
              xem lịch sử này.
            </p>
            <h3>4. Bên nhận dữ liệu, hạ tầng và thời gian lưu</h3>
            <h4>Máy chủ và nhà cung cấp hạ tầng</h4>
            <p>
              Website sử dụng <strong>Render</strong>. Máy chủ xử lý được cấu hình tại{" "}
              <strong>Singapore, ngoài Việt Nam</strong>. Dữ liệu cần cho phép toán được truyền tới
              hạ tầng này; vị trí máy chủ không bảo đảm mọi log, bản sao hoặc dữ liệu hạ tầng đều
              chỉ được xử lý tại Singapore.
            </p>
            <p>
              Bản public tắt cơ sở dữ liệu và lịch sử thao tác trên máy chủ. Điều đó không đồng
              nghĩa dịch vụ không có log kỹ thuật hoặc mọi bản sao trong bộ nhớ, file tạm và hạ tầng
              đều bị xóa ngay khi trả kết quả.
            </p>
            <p>
              Người vận hành xác nhận sử dụng gói Render miễn phí và không bật thêm analytics, dịch
              vụ giám sát, chuyển/lưu log hoặc sao lưu ngoài cấu hình dự án. Các luồng ứng dụng đã
              rà soát không tích hợp công cụ phân tích quảng cáo hoặc API AI.
            </p>
            <p>
              Người vận hành xác nhận workspace Render của dự án sử dụng gói <strong>Hobby</strong>.
              Theo <a href="https://render.com/docs/logging">tài liệu Render</a>, log dịch vụ trong
              trình xem của gói này được giữ <strong>7 ngày</strong>. Thời hạn này áp dụng cho log
              khả dụng trong trình xem, không phải cam kết xóa vật lý mọi bản sao kỹ thuật sau đúng
              7 ngày. Các xử lý hạ tầng khác phụ thuộc dịch vụ nhà cung cấp.
            </p>
            <p>
              Máy chủ có log lỗi và access log. Đường dẫn được ghi có thể bao gồm chuỗi truy vấn của
              URL; không suy từ việc log lỗi giới hạn trường rằng mọi lớp log đều không có dữ liệu
              khác.
            </p>
            <p>
              File tải lên được máy chủ đọc để xử lý; framework có cơ chế đóng file khi kết thúc xử
              lý yêu cầu. Việc đóng file không bảo đảm xóa vật lý mọi bản sao trong bộ nhớ, lưu trữ
              tạm hoặc hạ tầng. Không có cam kết khôi phục được nội dung phép toán đã gửi.
            </p>
            <h4>Thư liên hệ và hồ sơ yêu cầu</h4>
            <p>
              Thư được chuyển qua dịch vụ email của người gửi và hộp thư <strong>Gmail</strong> tiếp
              nhận. Thời hạn lịch sử trình duyệt 1 giờ không áp dụng cho thư liên hệ. Không có cam
              kết dữ liệu email chỉ được xử lý tại Việt Nam hoặc Singapore.
            </p>
            <p>
              Thư liên hệ và hồ sơ yêu cầu được giữ{" "}
              <strong>tối đa 12 tháng sau khi xử lý xong</strong>, để theo dõi kết quả và giải quyết
              phản hồi liên quan; có thể xóa sớm khi không còn cần thiết hoặc theo yêu cầu hợp lệ.
              Nếu cần giữ vì tranh chấp hoặc nghĩa vụ pháp luật, chỉ giữ phần cần thiết, ghi căn cứ
              và xem xét lại hằng tháng.
            </p>
            <p>
              Phạm vi xóa do người vận hành quản lý gồm thư nhận, thư trả lời, tệp tải về, hồ sơ
              theo dõi và bản sao liên quan. Thư Gmail đến hạn được xóa vĩnh viễn khỏi Thùng rác.
              Việc này không bảo đảm bản sao tại nhà cung cấp hoặc hộp thư của người gửi được xóa
              cùng lúc.
            </p>
            <h3>5. Quyền của bạn và cách gửi yêu cầu</h3>
            <p>
              Theo phạm vi pháp luật áp dụng, bạn có quyền được biết; đồng ý, không đồng ý hoặc rút
              lại đồng ý; xem, chỉnh sửa, yêu cầu cung cấp hoặc xóa dữ liệu, hạn chế hoặc phản đối
              xử lý; khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường.
            </p>
            <p>
              Việc mở trang, đọc chính sách hoặc im lặng không được coi là đồng ý cho mọi hoạt động
              xử lý. Bạn có thể ngừng gửi yêu cầu mới và xóa dữ liệu trình duyệt; các thao tác đó
              không xóa log hạ tầng.
            </p>
            <p>
              Gửi yêu cầu tới{" "}
              <strong>
                <a href="mailto:quanhh0712@gmail.com">quanhh0712@gmail.com</a>
              </strong>
              , có thể dùng tiêu đề <strong>“Yêu cầu về dữ liệu — Cipher Workbench”</strong>. Nêu
              quyền muốn thực hiện, khoảng thời gian và thao tác liên quan, cùng thông tin tối thiểu
              giúp xác định yêu cầu. Không gửi khóa bí mật, mật khẩu, giấy tờ định danh hoặc toàn bộ
              tài liệu nhạy cảm trong thư ban đầu.
            </p>
            <p>
              <strong>Trần Quang Anh</strong> chịu trách nhiệm theo dõi hộp thư ít nhất mỗi ngày làm
              việc, tiếp nhận, xác minh trong mức cần thiết, xử lý và trả lời kết quả. Với dữ liệu
              trong thư liên hệ, ưu tiên phản hồi về địa chỉ đã gửi thư gốc. Khi có nghi ngờ hợp lý,
              người vận hành có thể đề nghị thêm thông tin phù hợp để xác minh quyền đối với dữ liệu
              cụ thể; không mặc định yêu cầu CCCD, mật khẩu hoặc khóa bí mật.
            </p>
            <ul>
              <li>
                <strong>Lịch sử chỉ nằm trên trình duyệt:</strong> bạn xem/xóa trên thiết bị của
                mình theo mục 3. Người vận hành không có bản lịch sử server public để truy xuất thay
                bạn.
              </li>
              <li>
                <strong>Thư liên hệ:</strong> người vận hành kiểm tra dữ liệu và bản sao trong phạm
                vi quản lý.
              </li>
              <li>
                <strong>Log hạ tầng:</strong> kiểm tra dữ liệu còn khả dụng và phối hợp Render khi
                cần; không cam kết tìm được mọi phép toán hoặc xóa riêng một dòng log.
              </li>
            </ul>
            <p>
              Nếu dữ liệu không còn hoặc không xác định được bản ghi, kết quả trả lời sẽ nêu phạm vi
              đã kiểm tra và giới hạn thực tế. Không yêu cầu gửi lại nội dung hoặc khóa đã dùng chỉ
              để mô tả một lần thử.
            </p>
            <h4>Thời hạn xử lý</h4>
            <p>
              Các thời hạn dưới đây theo khoản 2–4 Điều 5{" "}
              <a href="https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf">
                Nghị định 356/2025/NĐ-CP
              </a>
              , tính từ khi nhận yêu cầu đúng thủ tục.
            </p>
            <div
              className="privacy-dialog__table privacy-dialog__table--deadlines"
              role="region"
              tabIndex={0}
              aria-label="Loại yêu cầu"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Loại yêu cầu</th>
                    <th scope="col">Phản hồi, hướng dẫn</th>
                    <th scope="col">Thực hiện</th>
                    <th scope="col">Nếu cần bên xử lý hoặc bên thứ ba</th>
                    <th scope="col">Gia hạn một lần tối đa</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Rút đồng ý, hạn chế, phản đối xử lý</td>
                    <td>2 ngày làm việc</td>
                    <td>15 ngày</td>
                    <td>20 ngày</td>
                    <td>Thêm 15 ngày</td>
                  </tr>
                  <tr>
                    <td>Xem, chỉnh sửa, cung cấp dữ liệu</td>
                    <td>2 ngày làm việc</td>
                    <td>10 ngày</td>
                    <td>15 ngày</td>
                    <td>Thêm 10 ngày</td>
                  </tr>
                  <tr>
                    <td>Xóa dữ liệu</td>
                    <td>2 ngày làm việc</td>
                    <td>20 ngày</td>
                    <td>30 ngày</td>
                    <td>Thêm 20 ngày</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Chỉ thời hạn phản hồi 2 ngày được tính theo ngày làm việc; các mốc còn lại là ngày.
              Cột cần bên xử lý hoặc bên thứ ba không được cộng tuần tự vào thời hạn thông thường.
              Nếu cần gia hạn, người vận hành thông báo lý do, hạn mới và phải chứng minh việc gia
              hạn cần thiết, hợp lý. Các ngoại lệ khi thực hiện quyền được xem xét theo quy định
              pháp luật áp dụng.
            </p>
            <h3>6. Bảo vệ dữ liệu và phản ánh sự cố</h3>
            <p>
              Ứng dụng public sử dụng HTTPS và giới hạn trường ghi vào lịch sử trình duyệt. Những
              biện pháp này không bảo đảm an toàn tuyệt đối hoặc mã hóa đầu cuối.
            </p>
            <p>
              Báo sự cố nghi ngờ lộ hoặc sử dụng sai dữ liệu qua{" "}
              <strong>
                <a href="mailto:quanhh0712@gmail.com">quanhh0712@gmail.com</a>
              </strong>
              . Nêu thời điểm, biểu hiện và đường dẫn liên quan; không đưa dữ liệu riêng tư vào URL
              hoặc gửi thêm khóa, mật khẩu để chứng minh sự cố.
            </p>
            <p>
              Người vận hành tiếp nhận, đánh giá ảnh hưởng, giữ bằng chứng tối thiểu và phối hợp
              Render/Google khi liên quan. Việc thông báo cho cơ quan có thẩm quyền và người bị ảnh
              hưởng được xác định theo tình huống và quy định áp dụng. Thời gian khắc phục phụ thuộc
              nguyên nhân và phạm vi sự cố.
            </p>
            <h3>7. Cập nhật chính sách</h3>
            <p>
              Chính sách được rà soát khi thay đổi loại dữ liệu, mục đích, bên nhận, thời gian lưu
              hoặc cách thực hiện quyền. Phiên bản, ngày cập nhật và ngày hiệu lực được thể hiện ở
              đầu tài liệu khi bản công bố được duyệt. Thay đổi cần xin đồng ý theo pháp luật áp
              dụng phải được xử lý bằng cơ chế phù hợp; việc đăng bản chính sách mới không tự tạo ra
              sự đồng ý của người dùng.
            </p>
          </article>
        </dialog>
      )}
    </>
  );
}
