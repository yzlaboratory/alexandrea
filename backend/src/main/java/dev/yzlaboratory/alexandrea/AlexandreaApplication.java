package dev.yzlaboratory.alexandrea;

import dev.yzlaboratory.alexandrea.config.SsmParameterLoader;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class AlexandreaApplication {

    public static void main(String[] args) {
        SsmParameterLoader.load();
        SpringApplication.run(AlexandreaApplication.class, args);
    }
}
