const work = {
  start: 8 * 60,
  end: 15 * 60,
  breakStart: 11 * 60,
  breakEnd: 12 * 60,
  duration: 20,
};

const teachers = [
  { name: "د. أحمد علي", days: ["2027-01-10", "2027-01-11"] },
  { name: "د. سارة محمود", days: ["2027-01-11", "2027-01-13"] },
  { name: "د. عمر حسن", days: ["2027-01-12", "2027-01-14"] },
  { name: "د. هبة سمير", days: ["2027-01-10", "2027-01-14"] },
];

const courses = [
  {
    code: "MIS 231",
    name: "برمجة صفحات الويب",
    teachers: [teachers[0], teachers[1]],
  },
  {
    code: "MIS 232",
    name: "قواعد البيانات",
    teachers: [teachers[2], teachers[0]],
  },
  {
    code: "MIS 331",
    name: "تحليل وتصميم النظم",
    teachers: [teachers[1], teachers[3]],
  },
];

const choices = document.querySelector("#choices");
const schedule = document.querySelector("#schedule");
const slots = document.querySelector("#slots");
const message = document.querySelector("#message");
const back = document.querySelector("#back");
const form = document.querySelector("form");
const steps = document.querySelectorAll("li");
const title = document.querySelector("#title");
const summary = document.querySelector("#summary");

let step = 1;
let course, teacher, day, selectedTime;
const storageKey = "discussionBookings";

function dayName(date) {
  return new Date(date + "T12:00").toLocaleDateString("ar", {
    weekday: "long",
  });
}

function addCard(info, name, buttonText, action) {
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = "<bdi>" + info + "</bdi><h3>" + name + "</h3>";
  const button = document.createElement("button");
  button.textContent = buttonText;
  button.onclick = action;
  card.appendChild(button);
  choices.appendChild(card);
}

function showStep(n) {
  step = n;
  steps.forEach(function (item, index) {
    item.removeAttribute("aria-current");
    if (index + 1 === step) item.setAttribute("aria-current", "step");
  });
  choices.innerHTML = "";
  choices.hidden = step === 4;
  schedule.hidden = step !== 4;
  back.hidden = step === 1;

  if (step === 1) {
    title.textContent = "اختر المساق";
    summary.textContent = "المساقات المتاحة لمناقشة المشاريع النهائية";
    for (const item of courses) {
      addCard(item.code, item.name, "اختيار المساق", function () {
        course = item;
        showStep(2);
      });
    }
  } else if (step === 2) {
    title.textContent = "اختر المحاضر";
    summary.textContent = course.name;
    back.textContent = "→ العودة إلى المساقات";
    for (const item of course.teachers) {
      addCard(
        "عدد أيام المناقشة " + item.days.length,
        item.name,
        "اختيار المحاضر",
        function () {
          teacher = item;
          showStep(3);
        },
      );
    }
  } else if (step === 3) {
    title.textContent = "اختر يوم المناقشة";
    summary.textContent = course.name + " • " + teacher.name;
    back.textContent = "→ العودة إلى المحاضرين";
    for (const date of teacher.days) {
      addCard(date, dayName(date), "اختيار اليوم", function () {
        day = date;
        showStep(4);
      });
    }
  } else {
    title.textContent = "اختر موعد المناقشة";
    summary.textContent =
      course.name + " • " + teacher.name + " • " + dayName(day) + " " + day;
    back.textContent = "→ العودة إلى الأيام";
    selectedTime = null;
    form.reset();
    form.hidden = true;
    clearErrors();
    message.className = "";
    message.innerHTML =
      "<strong>اختر فترة متاحة</strong>سيظهر هنا نموذج بيانات الطالب";
    showSlots();
  }
  title.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

back.onclick = function () {
  showStep(step - 1);
};

function clock(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return String(hours).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

function timeRange(start) {
  return clock(start) + " – " + clock(start + work.duration);
}

function readBookings() {
  const data = localStorage.getItem(storageKey);
  return data ? JSON.parse(data) : [];
}

// لا نعتمد على المساق لأن المحاضر قد يدرّس أكثر من مساق
function isBooked(start, bookings) {
  return bookings.some(function (item) {
    return (
      item.teacher === teacher.name &&
      item.day === day &&
      start < item.end &&
      start + work.duration > item.start
    );
  });
}

function storageError() {
  message.className = "error";
  message.textContent =
    "تعذّر الوصول إلى الحجوزات. تحقق من السماح بالتخزين في المتصفح ثم أعد المحاولة.";
}

function showSlots() {
  slots.innerHTML = "";
  document.querySelector("#duration").textContent =
    work.duration + " دقيقة لكل فترة";
  let bookings;
  try {
    bookings = readBookings();
  } catch {
    storageError();
    return;
  }

  let breakShown = false;
  for (
    let start = work.start;
    start + work.duration <= work.end;
    start += work.duration
  ) {
    // تجاهل أي فترة تتداخل مع الاستراحة ولو جزئياً
    if (start < work.breakEnd && start + work.duration > work.breakStart) {
      if (!breakShown) {
        const bar = document.createElement("div");
        bar.className = "break";
        bar.textContent =
          "استراحة من " +
          clock(work.breakStart) +
          " إلى " +
          clock(work.breakEnd);
        slots.appendChild(bar);
        breakShown = true;
      }
      continue;
    }

    const button = document.createElement("button");
    button.className = "slot";
    button.disabled = isBooked(start, bookings);
    button.setAttribute("aria-pressed", start === selectedTime);
    button.innerHTML =
      '<bdi dir="ltr">' +
      timeRange(start) +
      "</bdi><span>" +
      (button.disabled ? "محجوز" : "متاح") +
      "</span>";
    const time = start;
    button.onclick = function () {
      selectedTime = time;
      document.querySelector("#time").textContent = timeRange(time);
      message.textContent = "";
      form.hidden = false;
      showSlots();
      document.querySelector("#fullName").focus();
    };
    slots.appendChild(button);
  }
}

function clearErrors() {
  for (const field of form.querySelectorAll("input")) {
    field.nextElementSibling.textContent = "";
    field.removeAttribute("aria-invalid");
  }
}

function error(field, text) {
  field.nextElementSibling.textContent = text;
  field.setAttribute("aria-invalid", "true");
}

function validate() {
  clearErrors();
  const name = document.querySelector("#fullName");
  const number = document.querySelector("#number");
  const email = document.querySelector("#email");
  const project = document.querySelector("#project");

  name.value = name.value.trim().replace(/ +/g, " ");
  project.value = project.value.trim();
  if (!name.checkValidity() || !/^[A-Za-zء-غف-ي ]{3,100}$/.test(name.value)) {
    error(name, "أدخل من 3 إلى 100 حرف عربي أو إنجليزي بدون أرقام أو رموز.");
  }
  if (!number.checkValidity() || !/^[0-9]{8}$/.test(number.value)) {
    error(number, "أدخل 8 أرقام فقط دون مسافات.");
  }
  if (
    !email.checkValidity() ||
    email.value.length > 100 ||
    !/^[^\s@.]+(\.[^\s@.]+)*@[^\s@.]+(\.[^\s@.]+)+$/.test(email.value)
  ) {
    error(
      email,
      "أدخل بريدًا صحيحًا لا يتجاوز 100 حرف مثل student@example.com",
    );
  }
  if (
    !project.checkValidity() ||
    project.value.length < 5 ||
    project.value.length > 100
  ) {
    error(project, "أدخل عنوانًا من 5 إلى 100 حرف.");
  }
  const firstError = form.querySelector('[aria-invalid="true"]');
  if (firstError) {
    firstError.focus();
    return false;
  }
  return true;
}

form.onsubmit = function (event) {
  event.preventDefault();
  if (step !== 4 || selectedTime === null || !validate()) return;

  // نقرأ من جديد فقد يكون الموعد حُجز في تبويب آخر
  try {
    const bookings = readBookings();
    if (isBooked(selectedTime, bookings)) {
      selectedTime = null;
      form.hidden = true;
      message.className = "error";
      message.textContent = "حُجزت هذه الفترة بالفعل. اختر فترة أخرى.";
      showSlots();
      return;
    }
    bookings.push({
      course: course.name,
      teacher: teacher.name,
      day: day,
      start: selectedTime,
      end: selectedTime + work.duration,
      name: document.querySelector("#fullName").value,
      number: document.querySelector("#number").value,
      email: document.querySelector("#email").value,
      project: document.querySelector("#project").value,
    });
    localStorage.setItem(storageKey, JSON.stringify(bookings));
  } catch {
    storageError();
    return;
  }

  message.className = "success";
  message.innerHTML =
    "<strong>تم تأكيد الحجز بنجاح</strong>" +
    teacher.name +
    "<br>" +
    dayName(day) +
    " " +
    day +
    '<br><bdi dir="ltr">' +
    timeRange(selectedTime) +
    "</bdi>";
  selectedTime = null;
  form.reset();
  form.hidden = true;
  showSlots();
  message.scrollIntoView({ block: "nearest" });
};

showStep(1);
