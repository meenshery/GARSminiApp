import './index.css'

document.addEventListener('DOMContentLoaded', () => {
  const apiUrl = document.body.dataset.apiUrl
  const status = document.querySelector('.A_Status')

  fetch(apiUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      return response.json()
    })
    .then((games) => {
      renderGames(games)

      if (games.length === 0) {
        status.innerText = 'Анонсов пока нет'
      } else {
        status.innerText = ''
      }
    })
    .catch((error) => {
      status.innerText = 'Не удалось загрузить игры'
      console.error(error)
    })
})

function renderGames(games) {
  const container = document.querySelector('.C_Games')

  container.innerHTML = ''

  games.forEach((game) => {
    const card = document.createElement('article')
    card.classList.add('M_GameCard')

    if (game.cover_url) {
      const cover = document.createElement('img')
      cover.classList.add('Q_GameCover')
      cover.src = game.cover_url
      cover.alt = ''
      cover.loading = 'lazy'

      card.appendChild(cover)
    }

    const title = document.createElement('h2')
    title.classList.add('A_GameTitle')
    title.innerText = game.title

    const releaseDate = document.createElement('p')
    releaseDate.classList.add('A_GameText')

    if (game.release_date) {
      const date = new Date(`${game.release_date}T00:00:00`)
      releaseDate.innerText = date.toLocaleDateString('ru-RU')
    } else {
      releaseDate.innerText = game.release_window || 'Дата пока не объявлена'
    }

    const platforms = document.createElement('p')
    platforms.classList.add('A_GameText')
    platforms.innerText = game.platforms
      .map((platform) => platform.name)
      .join(', ')

    const description = document.createElement('p')
    description.classList.add('A_GameText')
    description.innerText = game.short_description || game.description

    card.appendChild(title)
    card.appendChild(releaseDate)
    card.appendChild(platforms)
    card.appendChild(description)

    container.appendChild(card)
  })
}
