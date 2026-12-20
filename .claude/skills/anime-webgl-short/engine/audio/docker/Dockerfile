# sfizz 1.2.3 built from its release tarball; only the offline renderer is needed
FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends build-essential cmake curl ca-certificates libsndfile1-dev pkg-config && rm -rf /var/lib/apt/lists/*
RUN curl -sL https://github.com/sfztools/sfizz/releases/download/1.2.3/sfizz-1.2.3.tar.gz | tar xz -C /opt
WORKDIR /opt/sfizz-1.2.3/build
RUN cmake .. -DCMAKE_BUILD_TYPE=Release -DSFIZZ_JACK=OFF -DSFIZZ_RENDER=ON -DSFIZZ_LV2=OFF -DSFIZZ_VST=OFF -DSFIZZ_AU=OFF -DSFIZZ_SHARED=OFF -DSFIZZ_TESTS=OFF -DSFIZZ_DEMOS=OFF -DSFIZZ_DEVTOOLS=OFF -DSFIZZ_BENCHMARKS=OFF && make -j8 sfizz_render && cp clients/sfizz_render /usr/local/bin/ 2>/dev/null || find . -name sfizz_render -type f -exec cp {} /usr/local/bin/ \;
WORKDIR /work
ENTRYPOINT ["sfizz_render"]
