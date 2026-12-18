import './index.css'

let games = []
let section = 'upcoming'
let period = 'all'
let loading = false
let loaded = false
let lastDay = getCurrentDay()

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.A_SectionButton').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.section === section) return

      section = button.dataset.section
      document.body.dataset.apiUrl = button.dataset.apiUrl

      document.querySelectorAll('.A_SectionButton').forEach((item) => {
        item.setAttribute('aria-pressed', String(item === button))
      })

      document.querySelector('.M_Periods').hidden = section === 'released'
      loadGames()
    })
  })

  document.querySelectorAll('.A_PeriodButton').forEach((button) => {
    button.addEventListener('click', () => {
      period = button.dataset.days
      updatePeriodButtons()
      renderGames()
    })
  })

  document.querySelector('#platform').addEventListener('change', renderGames)
  document.querySelector('#genre').addEventListener('change', renderGames)
  document
    .querySelector('.A_ResetButton')
    .addEventListener('click', resetFilters)
  document.querySelector('.A_RetryButton').addEventListener('click', loadGames)

  loadGames()

  setInterval(() => {
    const currentDay = getCurrentDay()

    if (loaded && !loading && currentDay !== lastDay) {
      loadGames()
    }
  }, 60000)
})

function loadGames() {
  games = []
  loaded = false
  setLoading(true)

  document.querySelector('.C_Games').innerHTML = ''
  document.querySelector('.A_ResultCount').innerText = ''
  document.querySelector('.A_RetryButton').hidden = true

  const status = document.querySelector('.A_Status')
  status.hidden = false
  status.innerText = 'Загружаем игры…'

  fetch(document.body.dataset.apiUrl)
    .then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status)
      return response.json()
    })
    .then((data) => {
      if (!Array.isArray(data)) throw new Error('Expected an array of games')

      games = data
      lastDay = getCurrentDay()

      populateSelect('#platform', 'platforms', 'Все платформы')
      populateSelect('#genre', 'genres', 'Все жанры')

      loaded = true
      setLoading(false)
      renderGames()
    })
    .catch((error) => {
      loaded = false
      setLoading(false)

      document.querySelector('.C_Games').innerHTML = ''
      status.hidden = false
      status.innerText = 'Не удалось загрузить игры'
      document.querySelector('.A_RetryButton').hidden = false

      console.error(error)
    })
}

function setLoading(value) {
  loading = value
  document.querySelector('.C_Games').setAttribute('aria-busy', String(value))

  document
    .querySelectorAll(
      '.A_SectionButton, .A_PeriodButton, .A_Select, .A_ResetButton, .A_RetryButton'
    )
    .forEach((control) => {
      control.disabled = value
    })
}

function populateSelect(selector, field, label) {
  const select = document.querySelector(selector)
  const previousValue = select.value
  const items = []

  games.forEach((game) => {
    game[field].forEach((item) => {
      if (!items.some((existing) => existing.id === item.id)) {
        items.push(item)
      }
    })
  })

  items.sort((first, second) => first.name.localeCompare(second.name, 'ru'))
  select.innerHTML = ''

  const allOption = document.createElement('option')
  allOption.value = ''
  allOption.innerText = label
  select.appendChild(allOption)

  items.forEach((item) => {
    const option = document.createElement('option')
    option.value = item.id
    option.innerText = item.name
    select.appendChild(option)
  })

  if (items.some((item) => String(item.id) === previousValue)) {
    select.value = previousValue
  }
}

function updatePeriodButtons() {
  document.querySelectorAll('.A_PeriodButton').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.days === period))
  })
}

function resetFilters() {
  period = 'all'
  document.querySelector('#platform').value = ''
  document.querySelector('#genre').value = ''

  updatePeriodButtons()
  renderGames()
}

function filterGames(items, activeSection, activePeriod, platformId, genreId) {
  const filtered = items.filter((game) => {
    if (game.release_status !== activeSection) return false

    if (
      platformId &&
      !game.platforms.some((item) => String(item.id) === platformId)
    ) {
      return false
    }

    if (genreId && !game.genres.some((item) => String(item.id) === genreId)) {
      return false
    }

    if (activeSection === 'upcoming' && activePeriod !== 'all') {
      if (!game.release_date) return false

      const days = getDaysUntil(game.release_date)

      if (days < 0 || days >= Number(activePeriod)) return false
    }

    return true
  })

  filtered.sort((first, second) => {
    if (!first.release_date && !second.release_date) {
      return first.title.localeCompare(second.title, 'ru')
    }

    if (!first.release_date) return 1
    if (!second.release_date) return -1

    const difference =
      parseDate(first.release_date) - parseDate(second.release_date)

    if (difference === 0) {
      return first.title.localeCompare(second.title, 'ru')
    }

    return activeSection === 'upcoming' ? difference : -difference
  })

  return filtered
}

function renderGames() {
  if (!loaded) return

  const platformId = document.querySelector('#platform').value
  const genreId = document.querySelector('#genre').value
  const filtered = filterGames(games, section, period, platformId, genreId)
  const container = document.querySelector('.C_Games')
  const status = document.querySelector('.A_Status')

  container.innerHTML = ''

  document.querySelector('.A_ResultCount').innerText =
    'нашлось ' + filtered.length + ' игр'

  document.querySelector('.A_ResetButton').hidden = !(
    platformId ||
    genreId ||
    (section === 'upcoming' && period !== 'all')
  )

  status.hidden = filtered.length > 0
  status.innerText =
    games.length === 0
      ? 'В этом разделе пока нет игр'
      : 'Игр по этим фильтрам нет'

  let previousMonth = ''

  filtered.forEach((game) => {
    const month = game.release_date ? game.release_date.slice(0, 7) : 'unknown'

    if (month !== previousMonth) {
      const heading = document.createElement('h2')
      heading.classList.add('A_MonthTitle')

      heading.innerText = game.release_date
        ? parseDate(game.release_date).toLocaleDateString('ru-RU', {
            month: 'long',
            year: 'numeric'
          })
        : 'Анонсированы, но точной даты ещё нет'

      container.appendChild(heading)
      previousMonth = month
    }

    container.appendChild(createGameCard(game))
  })
}

function createGameCard(game) {
  const card = document.createElement('article')
  card.classList.add('M_GameCard')

  const cover = document.createElement(game.cover_url ? 'img' : 'div')
  cover.classList.add('Q_GameCover')

  if (game.cover_url) {
    cover.src = game.cover_url
    cover.alt = ''
    cover.loading = 'lazy'
  } else {
    cover.setAttribute('aria-hidden', 'true')
  }

  const title = document.createElement('h3')
  title.classList.add('A_GameTitle')
  title.innerText = game.title

  const meta = document.createElement('div')
  meta.classList.add('M_ReleaseMeta')

  const date = document.createElement(game.release_date ? 'time' : 'span')
  date.classList.add('A_GameDate')

  if (game.release_date) {
    date.dateTime = game.release_date
    date.innerText = parseDate(game.release_date).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long'
    })
  } else {
    date.innerText = game.release_window || 'Дата не объявлена'
  }

  const countdown = document.createElement('span')
  countdown.classList.add('A_Countdown')
  countdown.innerText = getCountdown(game)

  if (game.release_status === 'released') {
    countdown.classList.add('A_Countdown--released')
  } else if (game.release_date) {
    const days = getDaysUntil(game.release_date)

    if (days >= 0 && days < 7) {
      countdown.classList.add('A_Countdown--soon')
    }
  }

  meta.appendChild(date)
  meta.appendChild(countdown)

  const description = document.createElement('p')
  description.classList.add('A_GameText')
  description.innerText = game.short_description || game.description || ''

  const platforms = document.createElement('p')
  platforms.classList.add('A_GamePlatforms')
  platforms.innerText = game.platforms.map((item) => item.name).join(', ')

  card.appendChild(meta)
  card.appendChild(cover)
  card.appendChild(title)
  card.appendChild(description)
  card.appendChild(platforms)

  return card
}

function parseDate(value) {
  return new Date(value + 'T00:00:00')
}

function getCurrentDay() {
  return new Date().toISOString().slice(0, 10)
}

function getDaysUntil(value) {
  return Math.round(
    (Date.parse(value) - Date.parse(getCurrentDay())) / 86400000
  )
}

function getDayWord(value) {
  const lastTwo = value % 100
  const last = value % 10

  if (lastTwo >= 11 && lastTwo <= 14) return 'дней'
  if (last === 1) return 'день'
  if (last >= 2 && last <= 4) return 'дня'

  return 'дней'
}

function getCountdown(game) {
  if (!game.release_date) return 'Дата пока неизвестна'

  const days = getDaysUntil(game.release_date)

  if (game.release_status === 'released') {
    const passed = -days

    if (passed < 0) return 'Дата пока неизвестна'
    if (passed === 0) return 'Вышла сегодня'
    if (passed === 1) return 'Вышла вчера'

    return 'Вышла ' + passed + ' ' + getDayWord(passed) + ' назад'
  }

  if (days < 0) return 'Дата пока неизвестна'
  if (days === 0) return 'Сегодня'
  if (days === 1) return 'Завтра'

  return 'Через ' + days + ' ' + getDayWord(days)
}
